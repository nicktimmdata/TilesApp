// Allow Metro-bundled .sql files to be imported as asset modules.
// metro.config.js registers 'sql' as an asset extension; require(...) returns
// an asset module reference that Asset.fromModule() resolves to a localUri.
declare module '*.sql' {
  const asset: number;
  export default asset;
}
