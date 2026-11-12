/** Số phiên bản của app, để người dùng đối chiếu bản đang chạy. */
export function Version() {
  return (
    <span className="ui-version" data-testid="app-version" title="Phiên bản của app">
      v{__APP_VERSION__}
    </span>
  );
}
