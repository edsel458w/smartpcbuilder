import { Cpu, House, LayoutGrid, ReceiptText, Workflow } from "lucide-react";

export const NAV_ITEMS = [
  { to: "/", label: "Beranda", Icon: House },
  { to: "/builder", label: "Rakit PC", Icon: Cpu },
  { to: "/visualizer", label: "CP Visualizer", Icon: Workflow },
  { to: "/summary", label: "Ringkasan", Icon: ReceiptText },
  { to: "/catalog", label: "Katalog", Icon: LayoutGrid },
];
