export function PageLoading({ title }: { title: string }) {
  return (
    <main
      id="main-content"
      className="container page-section page-loading"
      aria-busy="true"
    >
      <h1>{title}</h1>
      <p role="status">در حال بارگذاری محتوا؛ لطفاً کمی صبر کنید.</p>
      <div className="page-loading__cards" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </main>
  );
}
