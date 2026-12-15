export default function PreviewBanner() {
  return (
    <div className="preview-banner" role="status">
      <span>Preview: you are seeing unpublished changes. Visitors don’t see these yet.</span>
      <a href="/admin/preview/exit">Exit preview</a>
    </div>
  );
}
