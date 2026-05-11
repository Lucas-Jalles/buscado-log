// --- ESTADO GLOBAL DA BUSCA DE LOGS ---
let searchState = {
  isSearching: false,
  statusMessage: 'Pronto para buscar.',
  results: [],
  searchParams: null,
  lastSearchPage: 0, // Para busca incremental
  currentFunctionIndex: 0,
  canContinue: false // Indica se há mais páginas para buscar
};
let userAborted = false;

// Configura a cor do "badge" quando a extensão é instalada/atualizada
chrome.runtime.onInstalled.addListener(() => {
  chrome.action.setBadgeBackgroundColor({ color: '#D93025' });
  chrome.action.setBadgeTextColor({ color: '#FFFFFF' });
});

// --- FUNÇÃO PARA NOTIFICAR O POPUP (SE ABERTO) ---
function notifyPopup(message) {
  chrome.runtime.sendMessage(message).catch(error => {
    if (!error.message.includes("Receiving end does not exist")) {
      console.error("Erro ao notificar popup:", error);
    }
  });
}

// --- LISTENER PRINCIPAL PARA COMANDOS DO POPUP ---
chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
  switch (message.type) {
    case 'START_SEARCH':
      if (searchState.isSearching) {
        notifyPopup({ type: 'UPDATE_STATUS', message: 'Busca já em andamento.' });
        break;
      }
      searchState.isSearching = true;
      searchState.statusMessage = 'Iniciando busca...';
      searchState.searchParams = message.payload;
      searchState.lastSearchPage = 0;
      searchState.currentFunctionIndex = 0;
      searchState.canContinue = false;
      userAborted = false;
      notifyPopup({ type: 'ZOHO_SEARCH_STARTED' });
      performSearch(message.payload, false);
      break;
    case 'CONTINUE_SEARCH':
      if (searchState.isSearching) {
        notifyPopup({ type: 'UPDATE_STATUS', message: 'Busca já em andamento.' });
        break;
      }
      if (!searchState.canContinue || !searchState.searchParams) {
        notifyPopup({ type: 'UPDATE_STATUS', message: 'Não há busca anterior para continuar.' });
        break;
      }
      searchState.isSearching = true;
      userAborted = false;
      notifyPopup({ type: 'ZOHO_SEARCH_STARTED' });
      performSearch(searchState.searchParams, true);
      break;
    case 'STOP_SEARCH':
      userAborted = true;
      searchState.isSearching = false;
      searchState.statusMessage = 'Busca interrompida pelo usuário.';
      notifyPopup({ type: 'ZOHO_SEARCH_STOPPED', canContinue: searchState.canContinue });
      break;
    case 'GET_SEARCH_STATUS':
      notifyPopup({ type: 'SEARCH_STATE_UPDATE', state: searchState });
      break;
    case 'CLEAR_RESULTS':
      searchState.results = [];
      searchState.statusMessage = 'Resultados limpos.';
      searchState.lastSearchPage = 0;
      searchState.currentFunctionIndex = 0;
      searchState.canContinue = false;
      chrome.action.setBadgeText({ text: '' });
      notifyPopup({ type: 'RESULTS_CLEARED' });
      break;
    case 'IMPORT_FUNCTIONS':
        await fetchAndSaveFunctions();
        break;
    case 'HARD_RESET_EXTENSION':
      searchState = { isSearching: false, statusMessage: 'Extensão reiniciada.', results: [], searchParams: null, lastSearchPage: 0, currentFunctionIndex: 0, canContinue: false };
      userAborted = false;
      chrome.action.setBadgeText({ text: '' });
      await chrome.storage.local.clear();
      console.log('Todos os dados foram limpos.');
      notifyPopup({ type: 'EXTENSION_RESET_COMPLETE' });
      break;
  }
  return true; 
});

// --- FUNÇÃO DE BUSCA DE TOKEN ---
const getFreshToken = async () => {
    try {
        let cookie = await chrome.cookies.get({
            url: 'https://crm.zoho.com',
            name: 'crmcsr'
        });
        if (!cookie || !cookie.value) {
            cookie = await chrome.cookies.get({
                url: 'https://crm.zoho.com',
                name: 'CSRF_TOKEN'
            });
        }
        if (cookie && cookie.value) {
            return cookie.value;
        }
        throw new Error("Cookie de segurança não encontrado. Certifique-se de ter uma aba logada no Zoho CRM.");
    } catch (e) {
        console.error("Erro em getFreshToken:", e);
        throw e;
    }
};

// --- FUNÇÃO PARA MOSTRAR A NOTIFICAÇÃO DE LOG ---
function showLogFoundNotification(foundId) {
  const notificationId = `zoho-log-found-${foundId}-${Date.now()}`;
  chrome.notifications.create(notificationId, {
    type: 'basic',
    iconUrl: 'icon128.png',
    title: 'Log do Zoho Encontrado!',
    message: `A busca localizou o log para o ID: ${foundId}`,
    priority: 1
  });
}

// --- LISTENER PARA O CLIQUE NA NOTIFICAÇÃO ---
chrome.notifications.onClicked.addListener((notificationId) => {
  chrome.windows.getLastFocused((window) => {
    if (window) {
      chrome.windows.update(window.id, { focused: true });
    }
  });
});


// --- LÓGICA PRINCIPAL DA BUSCA DE LOGS (COM SUPORTE A BUSCA INCREMENTAL) ---
async function performSearch(payload, isContinuation = false) {
  const { searchTermsString, functions, periodParams, directIdFields, nestedJsonFields } = payload;
  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
  
  if (!isContinuation) {
    chrome.action.setBadgeText({ text: '' });
    searchState.results = [];
  }

  try {
    const searchIdsSet = new Set(searchTermsString.split(/[,\n\r\t\s]+/).map(id => id.trim().toLowerCase()).filter(id => id.length > 0));
    if (searchIdsSet.size === 0) {
      throw new Error("Nenhum ID válido fornecido para a busca.");
    }

    // IDs já encontrados (para busca incremental)
    const foundIds = new Set(searchState.results.map(r => r.id.toString().trim().toLowerCase()));
    
    const orgId = '754067131';
    const MAX_PAGES = 50;

    let currentFuncIdx = isContinuation ? searchState.currentFunctionIndex : 0;
    let page = isContinuation ? searchState.lastSearchPage + 1 : 1;

    while (currentFuncIdx < functions.length && !userAborted && foundIds.size < searchIdsSet.size) {
      const currentFunc = functions[currentFuncIdx];
      let hasMoreRecords = true;

      const buildUrl = (p) => {
        let url = `https://crm.zoho.com/crm/v2.2/settings/functions/${currentFunc.id}/logs?page=${p}&per_page=200`;
        if (periodParams.period === 'custom') {
          url += `&period=custom&start_datetime=${encodeURIComponent(periodParams.start_datetime)}&end_datetime=${encodeURIComponent(periodParams.end_datetime)}&language=${periodParams.language}`;
        } else {
          url += `&period=${periodParams.period}`;
        }
        return url;
      };

      while (hasMoreRecords && page <= MAX_PAGES && !userAborted && foundIds.size < searchIdsSet.size) {
        searchState.statusMessage = `🔎 [${currentFunc.name}] Buscando pág ${page}... Encontrados ${foundIds.size}/${searchIdsSet.size}.`;
        searchState.lastSearchPage = page;
        searchState.currentFunctionIndex = currentFuncIdx;
        notifyPopup({ type: 'UPDATE_STATUS', message: searchState.statusMessage });

        const csrfToken = await getFreshToken();
        const listUrl = buildUrl(page);
        const response = await fetch(listUrl, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json', 'x-zcsrf-token': `crmcsrfparam=${csrfToken}`, 'x-crm-org': orgId },
        });

        if (!response.ok) throw new Error(`Erro na API de logs (Status: ${response.status})`);
        const responseData = await response.json();
        const logsFromThisPage = responseData.function_logs;
        if (!logsFromThisPage || logsFromThisPage.length === 0) {
          hasMoreRecords = false;
          continue;
        }

        for (const log of logsFromThisPage) {
          if (userAborted) break;
          try {
              const detailToken = await getFreshToken();
              const detailUrl = `https://crm.zoho.com/crm/v2.2/settings/functions/${currentFunc.id}/logs/${log.id}?period=past_24_hours`;
              const detailResponse = await fetch(detailUrl, {
              method: 'GET',
              headers: { 'Content-Type': 'application/json', 'x-zcsrf-token': `crmcsrfparam=${detailToken}`, 'x-crm-org': orgId },
            });
            if (!detailResponse.ok) continue;

            const detailData = await detailResponse.json();
            const logDetails = detailData.function_logs?.[0];
            if (!logDetails) continue;

            const rawArguments = logDetails.arguments;
            let innerData;
            try {
              innerData = (rawArguments && typeof rawArguments.data === 'string') ? JSON.parse(rawArguments.data) : rawArguments;
            } catch (e) {
              innerData = rawArguments;
            }
            
            let foundIdValue = null;
            for (const field of directIdFields) { if (innerData && innerData[field] != null) { foundIdValue = innerData[field]; break; } }
            if (foundIdValue === null) {
              for (const field of nestedJsonFields) {
                if (innerData && typeof innerData[field] === 'string') {
                  try {
                    const nestedParsed = JSON.parse(innerData[field]);
                    for (const nestedField of directIdFields) { if (nestedParsed[nestedField] != null) { foundIdValue = nestedParsed[nestedField]; break; } }
                  } catch (e) { /* Ignora */ }
                }
                if (foundIdValue !== null) break;
              }
            }

            if (foundIdValue) {
              const idDoLogTratado = String(foundIdValue).trim().toLowerCase();
              if (searchIdsSet.has(idDoLogTratado) && !foundIds.has(idDoLogTratado)) {
                const resultData = { id: foundIdValue, functionName: currentFunc.name, jsonData: logDetails };
                searchState.results.unshift(resultData);
                notifyPopup({ type: 'ZOHO_LOG_FOUND', data: resultData });
                foundIds.add(idDoLogTratado);
                
                showLogFoundNotification(foundIdValue);
                chrome.action.setBadgeText({ text: foundIds.size.toString() });
              }
              }
          } catch (e) { console.warn(`Erro no processamento do log ${log.id}:`, e); }
          await sleep(150);
        }
        
        hasMoreRecords = responseData.info?.more_records || false;
        searchState.canContinue = (hasMoreRecords || currentFuncIdx < functions.length - 1) && foundIds.size < searchIdsSet.size;
        
        if (hasMoreRecords) page++;
      } // Final do loop interno (Páginas de uma função)

      if (!userAborted && foundIds.size < searchIdsSet.size) {
        currentFuncIdx++;
        page = 1;
        searchState.lastSearchPage = 0;
        searchState.currentFunctionIndex = currentFuncIdx;
      } else { break; }
    } // Final do loop externo (Fila de funções)

    if (userAborted) {
      searchState.statusMessage = '⏹️ Busca interrompida pelo usuário.';
      if (searchState.canContinue) {
        searchState.statusMessage += ' Você pode continuar de onde parou.';
      }
    } else {
      searchState.canContinue = false;
      searchState.statusMessage = foundIds.size === searchIdsSet.size ?
        `🎉 Busca completa! Todos os ${foundIds.size} ID(s) encontrados.` :
        `✅ Busca finalizada. Encontrados ${foundIds.size} de ${searchIdsSet.size} ID(s).`;
    }

  } catch (error) {
    console.error("A busca falhou:", error);
    searchState.statusMessage = `❌ Erro: ${error.message}`;
    searchState.canContinue = false;
  } finally {
    searchState.isSearching = false;
    notifyPopup({ 
      type: 'ZOHO_SEARCH_COMPLETE', 
      message: searchState.statusMessage,
      canContinue: searchState.canContinue 
    });
  }
}

// LÓGICA PARA BUSCAR E SALVAR TODAS AS FUNÇÕES DO ZOHO
async function fetchAndSaveFunctions() {
    const orgId = '754067131';
    let allFunctions = [];
    let start = 1;
    const limit = 200; 
    const MAX_PAGES = 10; 

    try {
        while (true) {
            const csrfToken = await getFreshToken();
            const url = `https://crm.zoho.com/crm/v2/settings/functions?type=org&start=${start}&limit=${limit}`;

            console.log(`Fazendo fetch para URL de funções: ${url}`);
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'x-zcsrf-token': `crmcsrfparam=${csrfToken}`,
                    'x-crm-org': orgId
                }
            });

            const responseBodyText = await response.text(); 
            
            if (!response.ok) {
                console.error('Resposta da API de funções NÃO OK. Status:', response.status, 'Corpo da resposta:', responseBodyText);
                throw new Error(`Erro na API de funções (Status: ${response.status}): ${responseBodyText}`);
            }

            if (!responseBodyText.trim()) { 
                console.log('Corpo da resposta da API de funções está vazio. Assumindo fim das funções ou erro de corpo vazio.');
                break; 
            }

            let responseData;
            try {
                responseData = JSON.parse(responseBodyText);
            } catch (jsonError) {
                console.error('Erro ao fazer parse do JSON da API de funções:', jsonError, 'Resposta bruta que causou erro:', responseBodyText);
                throw new Error(`Erro ao interpretar resposta da API de funções: ${jsonError.message}. Resposta recebida: ${responseBodyText.substring(0, 200)}...`);
            }
            
            const functionsOnPage = responseData.functions; 
            const functionsFoundOnPage = functionsOnPage ? functionsOnPage.length : 0;

            if (functionsFoundOnPage > 0) {
                allFunctions = allFunctions.concat(functionsOnPage.map(func => ({
                    id: func.id, 
                    name: func.display_name || func.workflow.name 
                })));
                start += limit; 
            } else {
                console.log('Array de funções na resposta está vazio. Encerrando busca.');
                break; 
            }

            if ((start - 1) / limit >= MAX_PAGES) {
                console.warn(`Parando a busca de funções após ${MAX_PAGES} páginas para evitar abuso ou loop infinito.`);
                break;
            }
        }

        let { configuredFunctions } = await chrome.storage.local.get('configuredFunctions');
        configuredFunctions = configuredFunctions || [];
        const functionsMap = new Map(configuredFunctions.map(func => [func.id, func]));

        let newFunctionsAdded = 0;
        allFunctions.forEach(newFunc => {
            if (!functionsMap.has(newFunc.id)) {
                functionsMap.set(newFunc.id, newFunc);
                newFunctionsAdded++;
            } else {
                const existingFunc = functionsMap.get(newFunc.id);
                if (existingFunc.name !== newFunc.name) {
                    existingFunc.name = newFunc.name;
                }
            }
        });

        configuredFunctions = Array.from(functionsMap.values());

        await chrome.storage.local.set({ configuredFunctions: configuredFunctions });

        notifyPopup({
            type: 'IMPORT_FUNCTIONS_SUCCESS',
            payload: configuredFunctions,
            count: newFunctionsAdded
        });

    } catch (error) {
        console.error('ERRO GERAL na fetchAndSaveFunctions:', error);
        notifyPopup({
            type: 'IMPORT_FUNCTIONS_ERROR',
            error: error.message
        });
    }
}
