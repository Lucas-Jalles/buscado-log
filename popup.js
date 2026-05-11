// --- ELEMENTOS DA INTERFACE (LOGS) ---
const popoutButton = document.getElementById("popoutButton");
const resetExtensionButton = document.getElementById("resetExtensionButton");
const searchButton = document.getElementById("searchButton");
const stopButton = document.getElementById("stopButton");
const clearButton = document.getElementById("clearButton");
const searchTermInput = document.getElementById("searchTerm");
const statusDiv = document.getElementById("status");
const resultsContainer = document.getElementById("results-container");
const periodSelector = document.getElementById("periodSelector");
const customPeriod = document.getElementById("customPeriod");
const startDate = document.getElementById("startDate");
const startTime = document.getElementById("startTime");
const endDate = document.getElementById("endDate");
const endTime = document.getElementById("endTime");
const functionSearchInput = document.getElementById("functionSearchInput");
const functionSuggestions = document.getElementById("functionSuggestions");
const selectedFunctionsList = document.getElementById("selectedFunctionsList"); 
const periodInfo = document.getElementById("periodInfo");

// --- NOVOS ELEMENTOS (MELHORIAS) ---
const importIdsFile = document.getElementById("importIdsFile");
const saveTemplateButton = document.getElementById("saveTemplateButton");
const templatesList = document.getElementById("templatesList");
const historyList = document.getElementById("historyList");
const clearHistoryButton = document.getElementById("clearHistoryButton");
const contentSearchInput = document.getElementById("contentSearchInput");
const exportCsvButton = document.getElementById("exportCsvButton");
const exportExcelButton = document.getElementById("exportExcelButton");

// --- ELEMENTOS DA INTERFACE (CONFIG) ---
const directIdFieldsInput = document.getElementById("directIdFieldsInput");
const nestedJsonFieldsInput = document.getElementById("nestedJsonFieldsInput");
const saveConfigButton = document.getElementById("saveConfigButton");
const newFunctionIdInput = document.getElementById("newFunctionId");
const newFunctionNameInput = document.getElementById("newFunctionName");
const addFunctionButton = document.getElementById("addFunctionButton");
const configuredFunctionsList = document.getElementById("configuredFunctionsList");
const exportConfigButton = document.getElementById("exportConfigButton");
const importConfigButtonLabel = document.getElementById("importConfigButton");
const importConfigFile = document.getElementById("importConfigFile");
const importFunctionsButton = document.getElementById("importFunctionsButton");

// --- VARIÁVEIS DE ESTADO ---
let loadingInterval = null;
let configuredDirectIdFields = [];
let configuredNestedJsonFields = [];
let configuredFunctions = []; 
let currentSuggestionIndex = -1;
let savedTemplates = [];
let searchHistory = [];
let allResults = []; // Armazena todos os resultados para busca de conteúdo e exportação
let currentViewMode = 'json'; // 'json' ou 'tree'
let continueButton;
let selectedFunctionsArray = [];

const loadingMessages = [
  "Processando requisição...",
  "Buscando dados no servidor...",
  "Aguarde, processando informações...",
  "Carregando resultados...",
  "Consultando API do Zoho CRM...",
  "Analisando registros...",
  "Processando logs...",
  "Aguarde, quase concluído..."
];

// --- INICIALIZAÇÃO ---
document.addEventListener("DOMContentLoaded", async () => {

  // Ajuste: Criar o botão de continuar busca que estava faltando na interface
  continueButton = document.createElement("button");
  continueButton.id = "continueButton";
  continueButton.textContent = "⏯️ Continuar Busca";
  stopButton.parentNode.insertBefore(continueButton, stopButton.nextSibling);
  continueButton.addEventListener("click", () => {
    chrome.runtime.sendMessage({ type: "CONTINUE_SEARCH" });
  });

  // Funcionalidade de Janela Flutuante (Pop-out)
  chrome.windows.getCurrent((win) => {
    if (win.type === 'popup') {
      popoutButton.style.display = 'none'; // Oculta o botão se já estiver flutuando
    }
  });
  popoutButton.addEventListener("click", () => {
    chrome.windows.create({
      url: chrome.runtime.getURL("popup.html"),
      type: "popup",
      width: 590, // Levemente maior que 550 para evitar barras de rolagem horizontais
      height: 750
    });
    window.close(); // Fecha o popup original que não é flutuante
  });

  resetExtensionButton.addEventListener("click", () => {
    if (confirm("Tem certeza que deseja zerar toda a extensão? Isso limpará os resultados e as configurações salvas.")) {
      chrome.runtime.sendMessage({ type: "HARD_RESET_EXTENSION" });
    }
  });

  setDefaultDates();
  await loadConfigurations();
  await loadTemplates();
  await loadSearchHistory();
  await loadLastSearchInputs();
  setupPeriodSelector(); 
  updatePeriodInfo();
  setupFunctionSearch();
  renderConfiguredFunctions();
  setupFunctionConfig();
  setupNewFeatures();
  setupKeyboardShortcuts();

  // Ajuste: Recuperar estado da busca caso o popup tenha sido fechado e reaberto
  chrome.runtime.sendMessage({ type: 'GET_SEARCH_STATUS' });
});

// --- ATALHOS DE TECLADO ---
function setupKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    // Ctrl+Enter: Realizar busca
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault();
      if (!searchButton.disabled && searchButton.style.display !== 'none') {
        searchButton.click();
      }
    }
    
    // Esc: Parar busca
    if (e.key === 'Escape') {
      if (stopButton.style.display !== 'none') {
        stopButton.click();
      }
    }
    
    // Ctrl+L: Limpar resultados
    if (e.ctrlKey && e.key === 'l') {
      e.preventDefault();
      clearButton.click();
    }
    
    // Ctrl+F: Focar na busca de conteúdo
    if (e.ctrlKey && e.key === 'f') {
      e.preventDefault();
      contentSearchInput.focus();
    }
    
    // Ctrl+Shift+R: Resetar extensão
    if (e.ctrlKey && e.shiftKey && e.key === 'R') {
      e.preventDefault();
      resetExtensionButton.click();
    }
    
    // Ctrl+S: Salvar configurações (quando dentro das configurações)
    if (e.ctrlKey && e.key === 's') {
      const configDetails = document.querySelector('details[open] summary');
      if (configDetails && configDetails.textContent.includes('Configurações')) {
        e.preventDefault();
        saveConfigButton.click();
      }
    }
  });
}

// --- NOVAS FUNCIONALIDADES ---
function setupNewFeatures() {
  // Importar IDs de arquivo
  importIdsFile.addEventListener('change', handleImportIds);
  
  // Salvar template
  saveTemplateButton.addEventListener('click', handleSaveTemplate);
  
  // Limpar histórico
  clearHistoryButton.addEventListener('click', handleClearHistory);
  
  // Busca de conteúdo
  contentSearchInput.addEventListener('input', handleContentSearch);
  
  // Exportar CSV
  exportCsvButton.addEventListener('click', () => exportResults('csv'));
  
  // Exportar Excel
  exportExcelButton.addEventListener('click', () => exportResults('excel'));
}

// --- IMPORTAR IDs DE ARQUIVO ---
function handleImportIds(event) {
  const file = event.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const content = e.target.result;
      let ids = [];
      
      // Detectar se é CSV ou TXT
      if (file.name.endsWith('.csv')) {
        // Para CSV, tenta extrair da primeira coluna
        const lines = content.split(/\r?\n/);
        ids = lines.map(line => {
          const cols = line.split(/[,;\t]/);
          return cols[0].trim();
        }).filter(id => id.length > 0);
      } else {
        // Para TXT, separa por linha, vírgula, espaço, etc
        ids = content.split(/[,\n\r\t\s]+/).map(id => id.trim()).filter(id => id.length > 0);
      }
      
      // Adiciona os IDs ao campo de busca
      const currentValue = searchTermInput.value.trim();
      const newValue = currentValue ? currentValue + ', ' + ids.join(', ') : ids.join(', ');
      searchTermInput.value = newValue;
      
      updateStatus(`✅ ${ids.length} ID(s) importados do arquivo.`);
    } catch (error) {
      updateStatus(`❌ Erro ao ler arquivo: ${error.message}`, true);
    } finally {
      event.target.value = '';
    }
  };
  reader.readAsText(file);
}

// --- TEMPLATES DE BUSCA ---
async function loadTemplates() {
  const { templates } = await chrome.storage.local.get('templates');
  savedTemplates = templates || [];
  renderTemplates();
}

function renderTemplates() {
  templatesList.innerHTML = '';
  if (savedTemplates.length === 0) {
    templatesList.innerHTML = '<p style="text-align: center; color: #718096; padding: 12px; margin: 0; font-size: 12px;">Nenhum grupo de funções salvo.</p>';
    return;
  }
  
  savedTemplates.forEach((template, index) => {
    const div = document.createElement('div');
    div.className = 'template-item';
    
    const nameSpan = document.createElement('span');
    nameSpan.textContent = template.name;
    nameSpan.style.fontWeight = '600';
    
    const infoSpan = document.createElement('span');
    const funcCount = template.functions ? template.functions.length : (template.functionId ? 1 : 0);
    infoSpan.textContent = `${funcCount} função(ões)`;
    infoSpan.style.fontSize = '11px';
    infoSpan.style.color = '#718096';
    
    const buttonsDiv = document.createElement('div');
    buttonsDiv.style.display = 'flex';
    buttonsDiv.style.gap = '4px';
    
    const loadBtn = document.createElement('button');
    loadBtn.textContent = 'Selecionar';
    loadBtn.className = 'btn-small-primary';
    loadBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      loadTemplate(template);
    });
    
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Excluir';
    deleteBtn.className = 'btn-small-danger';
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteTemplate(index);
    });
    
    buttonsDiv.appendChild(loadBtn);
    buttonsDiv.appendChild(deleteBtn);
    
    div.appendChild(nameSpan);
    div.appendChild(infoSpan);
    div.appendChild(buttonsDiv);
    
    div.addEventListener('click', () => loadTemplate(template));
    
    templatesList.appendChild(div);
  });
}

async function handleSaveTemplate(e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  if (selectedFunctionsArray.length === 0) {
    updateStatus("❌ Selecione pelo menos uma função antes de salvar o grupo.", true);
    return;
  }
  
  const templateName = prompt("Digite um nome para este grupo de funções:");
  if (!templateName) return;
  
  const template = {
    name: templateName,
    functions: [...selectedFunctionsArray],
    createdAt: new Date().toISOString()
  };
  
  savedTemplates.push(template);
  await chrome.storage.local.set({ templates: savedTemplates });
  renderTemplates();
  document.getElementById("templatesDetails").open = true;
  updateStatus(`✅ Grupo "${templateName}" salvo com sucesso!`);
}

function loadTemplate(template) {
  if (template.functions) {
    selectedFunctionsArray = [...template.functions];
  } else if (template.functionId) {
    // Compatibilidade com templates antigos
    selectedFunctionsArray = [{ id: template.functionId, name: template.functionName }];
  } else {
    selectedFunctionsArray = [];
  }
  renderSelectedFunctions();
  functionSearchInput.value = "";
  
  updateStatus(`📋 Grupo "${template.name}" selecionado.`);
}

function loadHistorySearch(entry) {
  if (entry.functions) {
    selectedFunctionsArray = [...entry.functions];
  } else if (entry.functionId) {
    selectedFunctionsArray = [{ id: entry.functionId, name: entry.functionName }];
  } else {
    selectedFunctionsArray = [];
  }
  renderSelectedFunctions();
  
  searchTermInput.value = entry.searchTerms || "";
  periodSelector.value = entry.period || "past_24_hours";
  
  if (entry.period === 'custom') {
    startDate.value = entry.startDate || "";
    startTime.value = entry.startTime || "00:00";
    endDate.value = entry.endDate || "";
    endTime.value = entry.endTime || "23:59";
    customPeriod.classList.add('active');
  } else {
    customPeriod.classList.remove('active');
  }

  updatePeriodInfo();
  updateStatus(`📋 Parâmetros do histórico carregados.`);
}

async function deleteTemplate(index) {
  if (confirm(`Excluir o grupo "${savedTemplates[index].name}"?`)) {
    savedTemplates.splice(index, 1);
    await chrome.storage.local.set({ templates: savedTemplates });
    renderTemplates();
    updateStatus("🗑️ Grupo excluído.");
  }
}

// --- HISTÓRICO DE BUSCAS ---
async function loadSearchHistory() {
  const { history } = await chrome.storage.local.get('history');
  searchHistory = history || [];
  renderSearchHistory();
}

function renderSearchHistory() {
  historyList.innerHTML = '';
  if (searchHistory.length === 0) {
    historyList.innerHTML = '<p style="text-align: center; color: #718096; padding: 12px;">Nenhuma busca realizada ainda.</p>';
    return;
  }
  
  // Mostra as últimas 20 buscas
  const recentHistory = searchHistory.slice(-20).reverse();
  
  recentHistory.forEach((entry, reverseIndex) => {
    const index = searchHistory.length - 1 - reverseIndex;
    const div = document.createElement('div');
    div.className = 'template-item';
    
    const dateSpan = document.createElement('span');
    const date = new Date(entry.timestamp);
    dateSpan.textContent = date.toLocaleString('pt-BR');
    dateSpan.style.fontWeight = '600';
    dateSpan.style.fontSize = '11px';
    
    const infoSpan = document.createElement('span');
    infoSpan.textContent = `${entry.functionName} • ${entry.idsCount} ID(s) • ${entry.resultsCount} resultado(s)`;
    infoSpan.style.fontSize = '11px';
    infoSpan.style.color = '#718096';
    
    const rerunBtn = document.createElement('button');
    rerunBtn.textContent = 'Reexecutar';
    rerunBtn.className = 'btn-small-primary';
    rerunBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      loadHistorySearch(entry);
      setTimeout(() => searchButton.click(), 100);
    });
    
    div.appendChild(dateSpan);
    div.appendChild(infoSpan);
    div.appendChild(rerunBtn);
    
    div.addEventListener('click', () => {
      loadHistorySearch(entry);
    });
    
    historyList.appendChild(div);
  });
}

async function addToSearchHistory(searchData) {
  const historyEntry = {
    ...searchData,
    timestamp: new Date().toISOString()
  };
  
  searchHistory.push(historyEntry);
  
  // Manter apenas as últimas 100 buscas
  if (searchHistory.length > 100) {
    searchHistory = searchHistory.slice(-100);
  }
  
  await chrome.storage.local.set({ history: searchHistory });
  renderSearchHistory();
}

async function handleClearHistory() {
  if (confirm("Tem certeza que deseja limpar todo o histórico de buscas?")) {
    searchHistory = [];
    await chrome.storage.local.set({ history: [] });
    renderSearchHistory();
    updateStatus("🗑️ Histórico limpo.");
  }
}

// --- BUSCA POR PALAVRAS-CHAVE NO CONTEÚDO ---
function handleContentSearch() {
  const query = contentSearchInput.value.toLowerCase().trim();
  
  if (!query) {
    // Se vazio, mostra todos os resultados
    renderAllResults();
    return;
  }
  
  // Filtra resultados que contêm a palavra-chave
  const filtered = allResults.filter(result => {
    const jsonString = JSON.stringify(result.jsonData).toLowerCase();
    return jsonString.includes(query);
  });
  
  // Renderiza apenas os resultados filtrados
  resultsContainer.innerHTML = '';
  if (filtered.length === 0) {
    resultsContainer.innerHTML = '<p style="text-align: center; color: #718096; padding: 20px;">Nenhum resultado encontrado com esta palavra-chave.</p>';
  } else {
    filtered.forEach(result => displayResult(result));
    updateStatus(`🔍 ${filtered.length} de ${allResults.length} resultado(s) correspondem à busca.`);
  }
}

function renderAllResults() {
  resultsContainer.innerHTML = '';
  allResults.forEach(result => displayResult(result));
}

// --- EXPORTAÇÃO CSV/EXCEL ---
function exportResults(format) {
  if (allResults.length === 0) {
    updateStatus("❌ Nenhum resultado para exportar.", true);
    return;
  }
  
  try {
    if (format === 'csv') {
      exportToCsv();
    } else if (format === 'excel') {
      exportToExcel();
    }
  } catch (error) {
    updateStatus(`❌ Erro ao exportar: ${error.message}`, true);
  }
}

function exportToCsv() {
  // Prepara os dados para CSV
  const headers = ['ID do Log', 'Timestamp', 'Status', 'JSON Completo'];
  const rows = allResults.map(result => {
    const log = result.jsonData;
    return [
      result.id,
      log.executed_time || '',
      log.status || '',
      JSON.stringify(log).replace(/"/g, '""') // Escapa aspas duplas
    ];
  });
  
  // Monta o CSV
  let csvContent = headers.join(',') + '\n';
  rows.forEach(row => {
    csvContent += row.map(cell => `"${cell}"`).join(',') + '\n';
  });
  
  // Download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `zoho-logs-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  
  updateStatus(`✅ ${allResults.length} resultado(s) exportados para CSV.`);
}

function exportToExcel() {
  // Para Excel, vamos criar um HTML que pode ser aberto no Excel
  const headers = ['ID do Log', 'Timestamp', 'Status', 'Função', 'Argumentos'];
  const rows = allResults.map(result => {
    const log = result.jsonData;
    return [
      result.id,
      log.executed_time || '',
      log.status || '',
      log.function_name || '',
      JSON.stringify(log.arguments || {})
    ];
  });
  
  let htmlContent = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
    <head>
      <meta charset="UTF-8">
      <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet>
      <x:Name>Logs</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
      </x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
    </head>
    <body>
      <table border="1">
        <thead>
          <tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>
        </thead>
        <tbody>
          ${rows.map(row => `<tr>${row.map(cell => `<td>${escapeHtml(String(cell))}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
    </body>
    </html>
  `;
  
  const blob = new Blob([htmlContent], { type: 'application/vnd.ms-excel' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `zoho-logs-${new Date().toISOString().slice(0, 10)}.xls`;
  a.click();
  URL.revokeObjectURL(url);
  
  updateStatus(`✅ ${allResults.length} resultado(s) exportados para Excel.`);
}

function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

// --- FUNÇÕES DE PERSISTÊNCIA DE INPUTS ---
async function saveLastSearchInputs() {
  const lastInputs = {
    searchTerm: searchTermInput.value,
    selectedFunctions: selectedFunctionsArray,
    period: periodSelector.value,
    startDate: startDate.value,
    startTime: startTime.value,
    endDate: endDate.value,
    endTime: endTime.value
  };
  await chrome.storage.local.set({ lastSearchInputs: lastInputs });
}

async function loadLastSearchInputs() {
  const { lastSearchInputs } = await chrome.storage.local.get("lastSearchInputs");
  if (lastSearchInputs) {
    searchTermInput.value = lastSearchInputs.searchTerm || "";
    if (lastSearchInputs.selectedFunctions) {
        selectedFunctionsArray = lastSearchInputs.selectedFunctions;
    } else if (lastSearchInputs.selectedFunctionId) {
        selectedFunctionsArray = [{ id: lastSearchInputs.selectedFunctionId, name: lastSearchInputs.selectedFunctionName }];
    }
    renderSelectedFunctions();
    functionSearchInput.value = "";
    periodSelector.value = lastSearchInputs.period || "past_24_hours";
    startDate.value = lastSearchInputs.startDate || "";
    startTime.value = lastSearchInputs.startTime || "00:00";
    endDate.value = lastSearchInputs.endDate || "";
    endTime.value = lastSearchInputs.endTime || "23:59";
  }
}

// --- GERENCIAMENTO DA UI COM BASE NO ESTADO (LOGS) ---
function updateUIWithState(state) {
  toggleSearchState(state.isSearching, state.canContinue);
  updateStatus(state.statusMessage);
  
  allResults = state.results || [];
  renderAllResults();
}

function toggleSearchState(searching, canContinue = false) {
    searchButton.style.display = searching ? "none" : (canContinue ? "none" : "block");
    stopButton.style.display = searching ? "block" : "none";
    if (continueButton) {
        continueButton.style.display = (!searching && canContinue) ? "block" : "none";
    }
    searchTermInput.disabled = searching;
    functionSearchInput.disabled = searching;
    periodSelector.disabled = searching;
    [startDate, startTime, endDate, endTime].forEach(input => input.disabled = searching);

    if (searching) {
        if (loadingInterval) clearInterval(loadingInterval);
        loadingInterval = setInterval(() => {
            const message = loadingMessages[Math.floor(Math.random() * loadingMessages.length)];
            updateStatus(message);
        }, 4000);
    } else {
        if (loadingInterval) clearInterval(loadingInterval);
    }
}

// --- EVENT LISTENERS (BUSCA DE LOGS) ---
searchButton.addEventListener("click", async () => {
 const searchTerm = searchTermInput.value.trim();

 if (!searchTerm || selectedFunctionsArray.length === 0) {
   updateStatus("❌ Erro: Preencha os IDs e selecione pelo menos uma função.", true);
   return;
 }

 try {
   const periodParams = getPeriodParams();
   await saveLastSearchInputs();

   chrome.runtime.sendMessage({
     type: "START_SEARCH",
     payload: {
       searchTermsString: searchTerm,
       functions: selectedFunctionsArray,
       periodParams,
       directIdFields: configuredDirectIdFields,
       nestedJsonFields: configuredNestedJsonFields
     }
   });
 } catch (error) {
   updateStatus(`❌ Erro: ${error.message}`, true);
 }
});

stopButton.addEventListener("click", () => {
    chrome.runtime.sendMessage({ type: "STOP_SEARCH" });
});

clearButton.addEventListener("click", () => {
    resultsContainer.innerHTML = "";
    allResults = [];
    contentSearchInput.value = "";
    updateStatus("🗑️ Resultados de logs limpos.");
    chrome.runtime.sendMessage({ type: "CLEAR_RESULTS" });
});

// --- LISTENER GERAL DE MENSAGENS DO BACKGROUND SCRIPT ---
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
 try {
   switch(message.type) {
    case "ZOHO_SEARCH_STARTED":
      toggleSearchState(true);
      updateStatus("🔎 Busca iniciada...");
      allResults = [];
      break;
    case "ZOHO_LOG_FOUND":
      allResults.unshift(message.data);
      if (!contentSearchInput.value.trim()) {
        displayResult(message.data);
      } else {
        handleContentSearch(); // Reaplica o filtro
      }
      break;
    case "UPDATE_STATUS":
      updateStatus(message.message);
      break;
    case "ZOHO_SEARCH_COMPLETE":
    case "ZOHO_SEARCH_STOPPED":
      toggleSearchState(false, message.canContinue);
      updateStatus(message.message);
      
      // Adiciona ao histórico
      if (message.type === "ZOHO_SEARCH_COMPLETE") {
        const idsArray = searchTermInput.value.split(/[,\n\r\t]+/).map(id => id.trim()).filter(id => id.length > 0);
        const funcNames = selectedFunctionsArray.map(f => f.name).join(', ');
        addToSearchHistory({
          functions: [...selectedFunctionsArray],
          functionName: funcNames.length > 40 ? funcNames.substring(0, 37) + '...' : funcNames,
          searchTerms: searchTermInput.value,
          idsCount: idsArray.length,
          resultsCount: allResults.length,
          period: periodSelector.value,
          periodLabel: periodSelector.options[periodSelector.selectedIndex].text,
          startDate: startDate.value,
          startTime: startTime.value,
          endDate: endDate.value,
          endTime: endTime.value
        });
      }
      break;
    case "SEARCH_STATE_UPDATE":
      updateUIWithState(message.state);
      break;
    case "RESULTS_CLEARED":
      resultsContainer.innerHTML = "";
      allResults = [];
      updateStatus("Resultados limpos.");
      toggleSearchState(false, false);
      break;
    case "IMPORT_FUNCTIONS_SUCCESS":
      configuredFunctions = message.payload;
      renderConfiguredFunctions();
      updateStatus(`✅ ${message.count} funções importadas/atualizadas.`);
      alert("Funções importadas! Lembre-se de salvar todas as configurações para persistir as alterações.");
      break;
    case "IMPORT_FUNCTIONS_ERROR":
      updateStatus(`❌ Erro ao importar funções: ${message.error}`, true);
      break;
    case "EXTENSION_RESET_COMPLETE":
      alert("Extensão reiniciada com sucesso!");
      window.location.reload();
      break;
   }
 } catch (error) { console.error("Erro no listener do popup:", error); }
});

// --- FUNÇÕES DA INTERFACE ---
function setDefaultDates() {
  const today = new Date();

  const formatLocalDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  startDate.value = formatLocalDate(yesterday);
  endDate.value = formatLocalDate(today);
}

function setupPeriodSelector() {
  // Sincroniza o estado inicial da UI caso a última busca salva seja 'custom'
  if (periodSelector.value === "custom") {
    customPeriod.classList.add("active");
  } else {
    customPeriod.classList.remove("active");
  }

  periodSelector.addEventListener("change", () => {
    if (periodSelector.value === "custom") {
      customPeriod.classList.add("active");
    } else {
      customPeriod.classList.remove("active");
    }
    updatePeriodInfo();
  });
  
  [startDate, startTime, endDate, endTime].forEach(input => {
    input.addEventListener("change", updatePeriodInfo);
  });
}

function updatePeriodInfo() {
  let info = "";
  const selectedText = periodSelector.options[periodSelector.selectedIndex].text;
  if (periodSelector.value !== "custom") {
    info = `📅 Buscando logs: ${selectedText}`;
  } else {
     if (startDate.value && endDate.value) {
        const start = formatDateForDisplay(startDate.value, startTime.value);
        const end = formatDateForDisplay(endDate.value, endTime.value);
        info = `📅 Período: ${start} até ${end}`;
      } else {
        info = "📅 Selecione as datas de início e fim";
      }
  }
  if (periodInfo) {
    periodInfo.textContent = info;
  }
}

function formatDateForDisplay(dateStr, timeStr) {
  const date = new Date(`${dateStr}T${timeStr}`);
  return date.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function getPeriodParams() {
    const formatDateTimeWithTimezone = (date) => {
        const offset = date.getTimezoneOffset();
        const offsetHours = Math.floor(Math.abs(offset) / 60);
        const offsetMinutes = Math.abs(offset) % 60;
        const offsetSign = offset <= 0 ? "+" : "-";
        const timezoneStr = `${offsetSign}${offsetHours.toString().padStart(2, "0")}:${offsetMinutes.toString().padStart(2, "0")}`;
        return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, "0")}-${date.getDate().toString().padStart(2, "0")}T${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}:${date.getSeconds().toString().padStart(2, "0")}${timezoneStr}`;
    };

    const periodValue = periodSelector.value;
    if (periodValue === "custom") {
        const customStart = new Date(`${startDate.value}T${startTime.value}`);
        const customEnd = new Date(`${endDate.value}T${endTime.value}`);
        if (customStart >= customEnd) throw new Error("A data de início deve ser anterior à data de fim");
        return { period: "custom", start_datetime: formatDateTimeWithTimezone(customStart), end_datetime: formatDateTimeWithTimezone(customEnd), language: "deluge" };
    }
    return { period: periodValue };
}

// --- FUNÇÕES DE CONFIGURAÇÃO ---
async function loadConfigurations() {
    const result = await chrome.storage.local.get(["directIdFields", "nestedJsonFields", "configuredFunctions"]);
    configuredDirectIdFields = result.directIdFields || ["IdentificadorPedido", "IdExterno", "idExterno", "CrmId"];
    directIdFieldsInput.value = configuredDirectIdFields.join(", ");
    configuredNestedJsonFields = result.nestedJsonFields || ["Data"];
    nestedJsonFieldsInput.value = configuredNestedJsonFields.join(", ");
    configuredFunctions = result.configuredFunctions || [];
}

saveConfigButton.addEventListener("click", async () => {
    const directFieldsRaw = directIdFieldsInput.value.split(",").map(s => s.trim()).filter(s => s.length > 0);
    const nestedFieldsRaw = nestedJsonFieldsInput.value.split(",").map(s => s.trim()).filter(s => s.length > 0);
    configuredDirectIdFields = directFieldsRaw;
    configuredNestedJsonFields = nestedFieldsRaw;
    await chrome.storage.local.set({
        directIdFields: configuredDirectIdFields,
        nestedJsonFields: configuredNestedJsonFields,
        configuredFunctions: configuredFunctions
    });
    alert("✅ Todas as configurações salvas com sucesso!");
});

function setupFunctionSearch() {
    functionSearchInput.addEventListener("input", filterFunctionSuggestions);
    functionSearchInput.addEventListener("focus", () => { filterFunctionSuggestions(); functionSuggestions.style.display = "block"; });
    functionSearchInput.addEventListener("keydown", handleFunctionInputKeydown);
    document.addEventListener("click", (event) => { if (!functionSearchInput.parentNode.contains(event.target)) { functionSuggestions.style.display = "none"; currentSuggestionIndex = -1; } });
}

function filterFunctionSuggestions() {
    const query = functionSearchInput.value.toLowerCase().trim();
    functionSuggestions.innerHTML = "";
    currentSuggestionIndex = -1;
    const filtered = query === "" ? configuredFunctions : configuredFunctions.filter(func => func.name.toLowerCase().includes(query) || func.id.toLowerCase().includes(query));
    if (filtered.length === 0) { functionSuggestions.style.display = "none"; return; }
    filtered.forEach((func) => {
        const li = document.createElement("li");
        li.textContent = `${func.name} (ID: ${func.id})`;
        li.dataset.functionId = func.id;
        li.dataset.functionName = func.name;
        li.addEventListener("click", () => selectFunction(func));
        functionSuggestions.appendChild(li);
    });
    functionSuggestions.style.display = "block";
}

function handleFunctionInputKeydown(event) {
    const items = Array.from(functionSuggestions.children);
    if (items.length === 0) return;
    if (event.key === "ArrowDown") { event.preventDefault(); currentSuggestionIndex = (currentSuggestionIndex + 1) % items.length; highlightSuggestion(items); }
    else if (event.key === "ArrowUp") { event.preventDefault(); currentSuggestionIndex = (currentSuggestionIndex - 1 + items.length) % items.length; highlightSuggestion(items); }
    else if (event.key === "Enter") { event.preventDefault(); if (currentSuggestionIndex > -1) { items[currentSuggestionIndex].click(); } functionSuggestions.style.display = "none"; }
    else if (event.key === "Escape") { functionSuggestions.style.display = "none"; currentSuggestionIndex = -1; }
}

function highlightSuggestion(items) {
    items.forEach((item, index) => { item.classList.toggle("selected", index === currentSuggestionIndex); if (index === currentSuggestionIndex) item.scrollIntoView({ block: "nearest" }); });
}

function selectFunction(func) {
    if (!selectedFunctionsArray.some(f => f.id === func.id)) {
        selectedFunctionsArray.push(func);
        renderSelectedFunctions();
    }
    functionSearchInput.value = "";
    functionSuggestions.style.display = "none";
    currentSuggestionIndex = -1;
}

function renderSelectedFunctions() {
    selectedFunctionsList.innerHTML = "";
    selectedFunctionsArray.forEach((func, index) => {
        const chip = document.createElement("div");
        chip.className = "function-chip";
        chip.innerHTML = `<span>${func.name}</span>`;
        const removeBtn = document.createElement("button");
        removeBtn.innerHTML = "&times;";
        removeBtn.addEventListener("click", () => { selectedFunctionsArray.splice(index, 1); renderSelectedFunctions(); });
        chip.appendChild(removeBtn);
        selectedFunctionsList.appendChild(chip);
    });
}

function renderConfiguredFunctions() {
    configuredFunctionsList.innerHTML = "";
    if (configuredFunctions.length === 0) { configuredFunctionsList.innerHTML = "<p style=\"text-align: center; color: #718096;\">Nenhuma função configurada ainda.</p>"; return; }
    configuredFunctions.forEach((func, index) => {
        const div = document.createElement("div"); div.className = "function-list-item";
        const nameSpan = document.createElement("span"); nameSpan.textContent = func.name;
        const idSpan = document.createElement("span"); idSpan.textContent = ` (ID: ${func.id})`; idSpan.style.color = "#718096";
        const removeBtn = document.createElement("button"); removeBtn.textContent = "Remover"; removeBtn.dataset.index = index;
        removeBtn.addEventListener("click", (e) => removeFunction(parseInt(e.target.dataset.index)));
        div.appendChild(nameSpan); div.appendChild(idSpan); div.appendChild(removeBtn);
        configuredFunctionsList.appendChild(div);
    });
}

addFunctionButton.addEventListener("click", () => {
    const newId = newFunctionIdInput.value.trim();
    const newName = newFunctionNameInput.value.trim();
    if (!newId || !newName) { alert("Preencha o ID e o Nome."); return; }
    if (configuredFunctions.some(f => f.id === newId)) { alert("ID já existe."); return; }
    configuredFunctions.push({ id: newId, name: newName });
    newFunctionIdInput.value = ""; newFunctionNameInput.value = "";
    setupFunctionSearch(); renderConfiguredFunctions();
    alert("Função adicionada. Clique em \"Salvar Todas as Configurações\" para persistir.");
});

function removeFunction(index) {
    if (confirm(`Remover a função \"${configuredFunctions[index].name}\"?`)) {
        configuredFunctions.splice(index, 1);
        setupFunctionSearch(); renderConfiguredFunctions();
        alert("Função removida. Clique em \"Salvar Todas as Configurações\" para persistir.");
    }
}

function setupFunctionConfig() {
    importFunctionsButton.addEventListener("click", () => {
        if (confirm("Isso buscará e adicionará todas as funções da sua conta Zoho CRM. Funções existentes com o mesmo ID serão atualizadas. Deseja continuar?")) {
            updateStatus("⏳ Buscando funções do Zoho CRM..."); 
            chrome.runtime.sendMessage({ type: "IMPORT_FUNCTIONS" });
        }
    });
}

// --- EXPORT/IMPORT CONFIG ---
exportConfigButton.addEventListener("click", async () => {
    const config = {
        directIdFields: configuredDirectIdFields,
        nestedJsonFields: configuredNestedJsonFields,
        configuredFunctions: configuredFunctions,
        templates: savedTemplates,
        history: searchHistory
    };
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `zoho-logs-config-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
});

importConfigFile.addEventListener("change", (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const imported = JSON.parse(e.target.result);
            if (imported.directIdFields) { configuredDirectIdFields = imported.directIdFields; directIdFieldsInput.value = configuredDirectIdFields.join(", "); }
            if (imported.nestedJsonFields) { configuredNestedJsonFields = imported.nestedJsonFields; nestedJsonFieldsInput.value = configuredNestedJsonFields.join(", "); }
            if (imported.configuredFunctions) { configuredFunctions = imported.configuredFunctions; renderConfiguredFunctions(); }
            if (imported.templates) { savedTemplates = imported.templates; await chrome.storage.local.set({ templates: savedTemplates }); renderTemplates(); }
            if (imported.history) { searchHistory = imported.history; await chrome.storage.local.set({ history: searchHistory }); renderSearchHistory(); }
            alert("Configurações importadas! Clique em \"Salvar Todas as Configurações\" para aplicar.");
        } catch (error) { alert("Erro ao ler o arquivo. Certifique-se de que é um JSON válido."); }
        finally { event.target.value = ""; }
    };
    reader.readAsText(file);
});

// --- VISUALIZAÇÃO EM ÁRVORE JSON ---
function createJsonTree(obj, level = 0) {
  const container = document.createElement('div');
  container.className = 'json-tree';
  
  if (typeof obj !== 'object' || obj === null) {
    const valueSpan = document.createElement('span');
    valueSpan.className = getValueClass(obj);
    valueSpan.textContent = JSON.stringify(obj);
    container.appendChild(valueSpan);
    return container;
  }
  
  const isArray = Array.isArray(obj);
  const entries = isArray ? obj.map((v, i) => [i, v]) : Object.entries(obj);
  
  entries.forEach(([key, value]) => {
    const nodeDiv = document.createElement('div');
    nodeDiv.className = 'json-tree-node';
    nodeDiv.style.marginLeft = `${level * 16}px`;
    
    const isExpandable = typeof value === 'object' && value !== null;
    
    if (isExpandable) {
      const toggle = document.createElement('span');
      toggle.className = 'json-tree-toggle';
      toggle.textContent = '▶';
      toggle.dataset.expanded = 'false';
      
      const keySpan = document.createElement('span');
      keySpan.className = 'json-tree-key';
      keySpan.textContent = `${key}: `;
      
      const childContainer = createJsonTree(value, level + 1);
      childContainer.style.display = 'none';
      
      toggle.addEventListener('click', () => {
        const expanded = toggle.dataset.expanded === 'true';
        toggle.dataset.expanded = !expanded;
        toggle.textContent = expanded ? '▶' : '▼';
        childContainer.style.display = expanded ? 'none' : 'block';
      });
      
      nodeDiv.appendChild(toggle);
      nodeDiv.appendChild(keySpan);
      container.appendChild(nodeDiv);
      container.appendChild(childContainer);
    } else {
      const keySpan = document.createElement('span');
      keySpan.className = 'json-tree-key';
      keySpan.textContent = `${key}: `;
      
      const valueSpan = document.createElement('span');
      valueSpan.className = getValueClass(value);
      valueSpan.textContent = JSON.stringify(value);
      
      nodeDiv.appendChild(keySpan);
      nodeDiv.appendChild(valueSpan);
      container.appendChild(nodeDiv);
    }
  });
  
  return container;
}

function getValueClass(value) {
  if (value === null) return 'json-tree-value-null';
  if (typeof value === 'string') return 'json-tree-value-string';
  if (typeof value === 'number') return 'json-tree-value-number';
  if (typeof value === 'boolean') return 'json-tree-value-boolean';
  return '';
}

// --- FUNÇÕES DE EXIBIÇÃO E UTILIDADES ---
function displayResult(data) {
    const id = data.id;
    const displayContent = data.jsonData;

    let processedJsonData = JSON.parse(JSON.stringify(displayContent));
    
    const tryParseJson = str => { 
        if (typeof str !== "string") return str;
        try { 
            const p = JSON.parse(str); 
            if (typeof p === "object") return p; 
        } catch(e) {} 
        return str; 
    };

    if (processedJsonData.arguments && typeof processedJsonData.arguments.data === "string") {
        processedJsonData.arguments.data = tryParseJson(processedJsonData.arguments.data);
    }
    if (processedJsonData.info_message && Array.isArray(processedJsonData.info_message)) {
        processedJsonData.info_message = processedJsonData.info_message.map(msg => tryParseJson(msg));
    }
    
    const jsonString = JSON.stringify(processedJsonData, null, 2);
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    const spanId = document.createElement("span"); 
    const funcLabel = data.functionName ? `<span style="font-size: 11px; color: var(--text-muted); font-weight: normal; margin-left: 8px;">(${data.functionName})</span>` : '';
    spanId.innerHTML = `🎯 Log Encontrado: <strong style="color: var(--primary); font-size: 14px; margin-left: 4px;">${id}</strong> ${funcLabel}`;

    const actionsDiv = document.createElement("div");
    actionsDiv.className = "result-actions";

    // Botão copiar
    const copyLogButton = document.createElement("button");
    copyLogButton.className = "result-action-btn"; 
    copyLogButton.title = "Copiar JSON";
    copyLogButton.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M4 1.5H3a2 2 0 0 0-2 2V14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3.5a2 2 0 0 0-2-2h-1v1h1a1 1 0 0 1 1 1V14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1h1v-1z"/><path d="M9.5 1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-3a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5h3zm-3-1A1.5 1.5 0 0 0 5 1.5v1A1.5 1.5 0 0 0 6.5 4h3A1.5 1.5 0 0 0 11 2.5v-1A1.5 1.5 0 0 0 9.5 0h-3z"/></svg>`;
    
    // Botão alternar visualização
    const toggleViewButton = document.createElement("button");
    toggleViewButton.className = "result-action-btn";
    toggleViewButton.title = "Alternar visualização (JSON/Árvore)";
    toggleViewButton.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M1 2.5A1.5 1.5 0 0 1 2.5 1h3A1.5 1.5 0 0 1 7 2.5v3A1.5 1.5 0 0 1 5.5 7h-3A1.5 1.5 0 0 1 1 5.5v-3zM2.5 2a.5.5 0 0 0-.5.5v3a.5.5 0 0 0 .5.5h3a.5.5 0 0 0 .5-.5v-3a.5.5 0 0 0-.5-.5h-3zm6.5.5A1.5 1.5 0 0 1 10.5 1h3A1.5 1.5 0 0 1 15 2.5v3A1.5 1.5 0 0 1 13.5 7h-3A1.5 1.5 0 0 1 9 5.5v-3zm1.5-.5a.5.5 0 0 0-.5.5v3a.5.5 0 0 0 .5.5h3a.5.5 0 0 0 .5-.5v-3a.5.5 0 0 0-.5-.5h-3zM1 10.5A1.5 1.5 0 0 1 2.5 9h3A1.5 1.5 0 0 1 7 10.5v3A1.5 1.5 0 0 1 5.5 15h-3A1.5 1.5 0 0 1 1 13.5v-3zm1.5-.5a.5.5 0 0 0-.5.5v3a.5.5 0 0 0 .5.5h3a.5.5 0 0 0 .5-.5v-3a.5.5 0 0 0-.5-.5h-3zm6.5.5A1.5 1.5 0 0 1 10.5 9h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 9 13.5v-3zm1.5-.5a.5.5 0 0 0-.5.5v3a.5.5 0 0 0 .5.5h3a.5.5 0 0 0 .5-.5v-3a.5.5 0 0 0-.5-.5h-3z"/></svg>`;
    
    actionsDiv.appendChild(copyLogButton);
    actionsDiv.appendChild(toggleViewButton);
    
    summary.appendChild(spanId); 
    summary.appendChild(actionsDiv);
    
    const contentDiv = document.createElement("div");
    contentDiv.style.position = "relative";
    
    const pre = document.createElement("pre"); 
    pre.id = `content-log-${id}-${Math.random()}`; 
    pre.textContent = jsonString;
    
    contentDiv.appendChild(pre);
    
    details.appendChild(summary); 
    details.appendChild(contentDiv);
    
    resultsContainer.prepend(details);

    copyLogButton.addEventListener("click", (event) => { 
        event.stopPropagation(); 
        copyToClipboard(jsonString); 
        showTemporaryFeedback(event.currentTarget, "✓"); 
    });

    toggleViewButton.addEventListener("click", (event) => {
        event.stopPropagation();
        const currentMode = contentDiv.dataset.mode || 'json';
        
        if (currentMode === 'json') {
            // Muda para árvore
            contentDiv.innerHTML = '';
            const treeView = createJsonTree(processedJsonData);
            contentDiv.appendChild(treeView);
            contentDiv.dataset.mode = 'tree';
        } else {
            // Volta para JSON
            contentDiv.innerHTML = '';
            const newPre = document.createElement("pre");
            newPre.textContent = jsonString;
            contentDiv.appendChild(newPre);
            contentDiv.dataset.mode = 'json';
        }
    });
}

function copyToClipboard(text) { navigator.clipboard.writeText(text).catch(err => console.error("Erro ao copiar: ", err)); }
function showTemporaryFeedback(element, message) { const o = element.innerHTML; element.innerHTML = message; setTimeout(() => { element.innerHTML = o; }, 1500); }
function updateStatus(message, isError = false) { statusDiv.innerHTML = message; statusDiv.style.color = isError ? "#f44336" : "#555"; }
