import qr from 'qr-image';

// The code holds the account number and, when asked for, an amount: payfikar:501000555123?amount=250
export const generateQRCode = (accountNumber, paise) =>
    qr.imageSync(`payfikar:${accountNumber}${paise ? `?amount=${paise / 100}` : ''}`, { type: 'svg', ec_level: 'M' });
