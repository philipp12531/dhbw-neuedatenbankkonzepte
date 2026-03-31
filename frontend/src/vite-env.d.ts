interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_SOCKET_URL?: string;
  readonly VITE_SOCKET_VERBOSE_LOGS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}