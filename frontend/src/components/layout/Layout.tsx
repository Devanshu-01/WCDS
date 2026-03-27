import { ReactNode } from "react";
import Navbar from "@/components/layout/Navbar";

interface Props {
  children: ReactNode;
}

export default function Layout({ children }: Props) {
  return (
    <div style={{ minHeight: "100vh", background: "#07111f" }}>
      <Navbar />
      <main className="page-content">
        {children}
      </main>
    </div>
  );
}
