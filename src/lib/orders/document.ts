/** One description of a slip or quotation, shown on screen, printed and written to PDF. */
export type OrderDocument = {
  title: "Order slip" | "Quotation request" | "Invoice";
  /** Absent on a quotation: nothing has been ordered yet. */
  number?: string;
  /** What the number is; an order number unless said otherwise. */
  numberLabel?: string;
  /** Further labelled facts, such as dates. */
  details?: [label: string, value: string][];
  date: string;
  status?: string;
  company: { name: string; address: string; phone: string; email: string };
  customer: {
    name: string;
    company?: string;
    phone?: string;
    email?: string;
    address?: string;
  };
  payment?: string;
  note?: string;
  items: { name: string; type: string; quantity: number }[];
  /** "Price to be discussed", or the amount an administrator recorded. */
  amount: string;
  footer: string;
};

export const documentTexts = (document: OrderDocument) => [
  ...Object.values(document.company),
  ...Object.values(document.customer),
  document.payment,
  document.note,
  ...(document.details ?? []).map(([, value]) => value),
  ...document.items.map((item) => item.name),
  document.footer,
];
