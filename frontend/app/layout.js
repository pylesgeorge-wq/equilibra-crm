import './globals.css';

export const metadata = {
  title: 'Equilibra Engenharia — CRM',
  description: 'Sistema de gestão de propostas e clientes da Equilibra Engenharia',
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
