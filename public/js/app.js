let currentInput = '';
let holdTimer = null;
const SECRET_CODE = '1305'; // Código para abrir menu/reexibir botão BLE
const BLE_SERVICE_UUID = '0000180d-0000-1000-8000-00805f9b34fb'; // UUID Genérico

// Registra Service Worker
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js');
}

function appendNum(num) {
    currentInput += num;
    document.getElementById('display').innerText = currentInput;
}

function appendOp(op) {
    currentInput += op;
    document.getElementById('display').innerText = currentInput;
}

function clearDisplay() {
    currentInput = '';
    document.getElementById('display').innerText = '0';
}

// Configuração do gatilho de 3s no botão de igual (=)
const equalsBtn = document.getElementById('btn-equals');

equalsBtn.addEventListener('mousedown', startTrigger);
equalsBtn.addEventListener('touchstart', startTrigger);

equalsBtn.addEventListener('mouseup', cancelTrigger);
equalsBtn.addEventListener('mouseleave', cancelTrigger);
equalsBtn.addEventListener('touchend', cancelTrigger);

function startTrigger(e) {
    e.preventDefault();
    holdTimer = setTimeout(() => {
        triggerEmergencyAlert("Disparo manual via teclado PWA");
    }, 3000); // 3 segundos
}

function cancelTrigger() {
    if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
        // Se soltou antes de 3s, faz a avaliação normal
        calculateResult();
    }
}

function calculateResult() {
    if (currentInput === SECRET_CODE) {
        openConfig();
        clearDisplay();
        return;
    }
    try {
        if (currentInput) {
            currentInput = eval(currentInput).toString();
            document.getElementById('display').innerText = currentInput;
        }
    } catch (e) {
        document.getElementById('display').innerText = 'Erro';
        currentInput = '';
    }
}

// Criptografia e Configurações Ocultas
function openConfig() {
    document.getElementById('modal-config').classList.remove('hidden');
    document.getElementById('btn-ble').classList.remove('hidden'); // Exibe botão BLE
}

function closeModal() {
    document.getElementById('modal-config').classList.add('hidden');
}

function saveSettings() {
    const chatId = document.getElementById('chat-id').value;
    if (chatId) {
        const encrypted = encryptData({ chatId: chatId });
        localStorage.setItem('sys_config', encrypted);
        alert('Configurações salvas.');
        closeModal();
    }
}

// Web Bluetooth API - Integração com Chaveiro BLE
async function connectBLE() {
    try {
        const device = await navigator.bluetooth.requestDevice({
            filters: [{ services: [BLE_SERVICE_UUID] }]
        });
        const server = await device.gatt.connect();
        const service = await server.getPrimaryService(BLE_SERVICE_UUID);
        const characteristic = await service.getCharacteristic('00002a37-0000-1000-8000-00805f9b34fb');

        characteristic.startNotifications();
        characteristic.addEventListener('characteristicvaluechanged', handleBLENotify);

        // Esconde botão após sucesso para não chamar atenção
        document.getElementById('btn-ble').classList.add('hidden');
        alert("Chaveiro Pareado!");
    } catch (error) {
        console.error("Erro BLE:", error);
    }
}

function handleBLENotify(event) {
    const value = new Uint8Array(event.target.value.buffer);
    if (value[0] === 0x91) { // Código de emergência enviado pelo hardware
        triggerEmergencyAlert("Disparo via Chaveiro BLE");
    }
}

// Captura GPS e Envio de Emergência
function triggerEmergencyAlert(source) {
    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(position => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            sendToFirebase(lat, lng, source);
        }, error => {
            sendToFirebase(null, null, source);
        }, { enableHighAccuracy: true });
    } else {
        sendToFirebase(null, null, source);
    }
}

// Alterado para envio direto via Telegram durante os testes locais
function sendToFirebase(lat, lng, source) {
    const configRaw = localStorage.getItem('sys_config');
    const config = decryptData(configRaw);

    if (!config || !config.chatId) {
        alert("Cadastre seu Chat ID no menu secreto (1305=) primeiro!");
        return;
    }

    const botToken = "8980371632:AAEuro5qObPw-mSaYKoooHwAKAi6StC3NNs";
    let mensagem = `🚨 *ALERTA DE EMERGÊNCIA*\nOrigem: ${source}\n`;
    
    if (lat && lng) {
        mensagem += `📍 Localização: https://maps.google.com/?q=${lat},${lng}`;
    } else {
        mensagem += `⚠️ GPS indisponível no momento do disparo.`;
    }

    fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            chat_id: config.chatId,
            text: mensagem,
            parse_mode: 'Markdown'
        })
    })
    .then(res => res.json())
    .then(data => {
        if (data.ok) {
            alert("Alerta de emergência enviado com sucesso para o Telegram!");
        } else {
            alert("Erro ao enviar mensagem: " + data.description);
        }
    })
    .catch(err => alert("Erro na requisição: " + err));
}