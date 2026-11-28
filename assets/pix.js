/*
  Gera o "Pix Copia e Cola" (BR Code, padrão do Banco Central) com valor exato.
  Não precisa de servidor nem de conta em serviço de pagamento.
*/

// Campo EMV: id + tamanho (2 dígitos) + valor
function pixCampo(id, valor) {
  return id + String(valor.length).padStart(2, "0") + valor;
}

// Remove acentos e caracteres que o padrão não aceita
function pixTexto(texto, limite) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9 .\-]/g, "")
    .trim()
    .slice(0, limite);
}

// CRC16-CCITT (polinômio 0x1021, valor inicial 0xFFFF), exigido no fim do código
function pixCRC16(texto) {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

// { chave, nome, cidade, valor (número), txid } -> texto do Pix Copia e Cola
function pixCopiaECola({ chave, nome, cidade, valor, txid = "***" }) {
  const conta = pixCampo("00", "br.gov.bcb.pix") + pixCampo("01", String(chave).trim());
  const id = String(txid).replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***";
  let codigo =
    pixCampo("00", "01") +
    pixCampo("26", conta) +
    pixCampo("52", "0000") +
    pixCampo("53", "986") +
    (valor ? pixCampo("54", Number(valor).toFixed(2)) : "") +
    pixCampo("58", "BR") +
    pixCampo("59", pixTexto(nome, 25)) +
    pixCampo("60", pixTexto(cidade, 15)) +
    pixCampo("62", pixCampo("05", txid === "***" ? "***" : id)) +
    "6304";
  return codigo + pixCRC16(codigo);
}
