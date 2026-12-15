/** Os serviços cobram em dólar; mostrar em real exigiria adivinhar a cotação. */
export const usd = (n: number) => `US$ ${n.toFixed(2).replace('.', ',')}`;
