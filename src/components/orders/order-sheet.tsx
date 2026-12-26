import Image from "next/image";
import logo from "@/assets/logo.png";
import type { OrderDocument } from "@/lib/orders/document";

/**
 * A slip, quotation or invoice as a sheet of paper: white with dark text in both themes, so what is on
 * screen is what prints.
 */
export function OrderSheet({ document }: { document: OrderDocument }) {
  const { company, customer } = document;
  const total = document.items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <article
      aria-label={document.title}
      className="print-sheet overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-card"
    >
      <div className="h-1.5 bg-[linear-gradient(90deg,#0b1f4d,#0563c1,#22c1f1)]" />
      <div className="space-y-6 p-5 sm:p-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <Image src={logo} alt="" width={48} height={48} className="h-12 w-auto shrink-0" />
            <div className="min-w-0">
              <p className="font-display text-base font-bold">{company.name}</p>
              <p className="max-w-xs text-xs text-slate-600">{company.address}</p>
              <p className="text-xs break-all text-slate-600">
                {company.phone} · {company.email}
              </p>
            </div>
          </div>
          <div className="sm:ml-auto sm:text-right">
            <p className="font-display text-xl font-bold text-[#0563c1]">{document.title}</p>
            {document.number && <p className="font-mono text-sm font-bold">{document.number}</p>}
            <p className="text-xs text-slate-600">{document.date}</p>
          </div>
        </header>

        <div className="grid gap-4 border-y border-slate-200 py-4 sm:grid-cols-2">
          <div className="min-w-0 text-sm">
            <h2 className="mb-1 text-xs font-semibold text-slate-500">Customer</h2>
            <p className="font-semibold">{customer.name}</p>
            {[customer.company, customer.phone, customer.email, customer.address]
              .filter(Boolean)
              .map((line) => (
                <p key={line} className="break-words text-slate-700">
                  {line}
                </p>
              ))}
          </div>
          <dl className="space-y-1.5 text-sm sm:text-right">
            {document.status && (
              <div>
                <dt className="text-xs font-semibold text-slate-500">Status</dt>
                <dd>
                  <span className="inline-block rounded-full border border-[#0563c1]/30 bg-[#0563c1]/10 px-3 py-0.5 text-sm font-bold text-[#04508f]">
                    {document.status}
                  </span>
                </dd>
              </div>
            )}
            {document.payment && (
              <div>
                <dt className="text-xs font-semibold text-slate-500">Payment method</dt>
                <dd className="font-medium">{document.payment}</dd>
              </div>
            )}
            {document.details?.map(([name, value]) => (
              <div key={name}>
                <dt className="text-xs font-semibold text-slate-500">{name}</dt>
                <dd className="font-medium break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <table className="w-full text-sm">
          <caption className="sr-only">Items</caption>
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
              <th scope="col" className="py-2 font-semibold">
                Item
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Type
              </th>
              <th scope="col" className="py-2 text-right font-semibold">
                Qty
              </th>
            </tr>
          </thead>
          <tbody>
            {document.items.map((item, index) => (
              <tr key={index} className="break-inside-avoid border-b border-slate-100 align-top">
                <td className="py-2.5 font-medium break-words">{item.name}</td>
                <td className="px-3 py-2.5 text-slate-600">{item.type}</td>
                <td className="py-2.5 text-right tabular-nums">{item.quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex break-inside-avoid flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
          <p className="text-sm text-slate-600">Total quantity: {total}</p>
          <p className="font-display text-base font-bold">{document.amount}</p>
        </div>

        {document.note && (
          <div className="break-inside-avoid text-sm">
            <h2 className="text-xs font-semibold text-slate-500">Your note</h2>
            <p className="break-words whitespace-pre-line text-slate-700">{document.note}</p>
          </div>
        )}
        <p className="break-inside-avoid border-t border-slate-200 pt-3 text-xs text-slate-500">
          {document.footer}
        </p>
      </div>
    </article>
  );
}
