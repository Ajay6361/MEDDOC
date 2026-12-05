// All money is stored and calculated as integer paise to avoid floating point errors.
export const toPaise = (rupees) => Math.round(Number(rupees) * 100);
export const fromPaise = (paise) => paise / 100;
