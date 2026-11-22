// Tệp di chuyển `.sql` được wrangler gói thành chuỗi (luật `Text` trong wrangler.toml).
declare module '*.sql' {
  const text: string;
  export default text;
}
