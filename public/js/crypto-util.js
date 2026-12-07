const SECRET_SALT = "ChaveSeguraProjeto2026!#";

function encryptData(data) {
    return CryptoJS.AES.encrypt(JSON.stringify(data), SECRET_SALT).toString();
}

function decryptData(ciphertext) {
    try {
        const bytes = CryptoJS.AES.decrypt(ciphertext, SECRET_SALT);
        const originalText = bytes.toString(CryptoJS.enc.Utf8);
        return originalText ? JSON.parse(originalText) : null;
    } catch (e) {
        return null;
    }
}