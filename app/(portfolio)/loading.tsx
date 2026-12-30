// AIDEV-NOTE: The spinner is fixed and takes no space. The outer min-h-screen keeps
// the footer below the screen; without it the footer shows first and then jumps away.
export default function Loading() {
  return (
    <div className="min-h-screen w-full">
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-200 border-t-transparent"></div>
          <p className="text-sm text-blue-200">Loading...</p>
        </div>
      </div>
    </div>
  );
}
