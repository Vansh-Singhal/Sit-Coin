export const rupees = (paise) =>
    '₹' + (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 });

export const firstName = (user) => user.fullname.split(' ')[0];
