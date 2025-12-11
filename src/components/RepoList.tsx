import { useState, useEffect, useCallback } from 'react';
import type { Repository, GitHubUser, VisibilityAction } from '../types';
import { githubService } from '../services/github';
import { ConfirmationModal } from './ConfirmationModal';

interface RepoListProps {
  user: GitHubUser;
  onLogout: () => void;
}

type ModalState = {
  type: 'visibility' | 'delete' | null;
  action?: VisibilityAction;
};

export function RepoList({ user, onLogout }: RepoListProps) {
  const [repos, setRepos] = useState<Repository[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [filter, setFilter] = useState<'all' | 'public' | 'private'>('all');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<ModalState>({ type: null });
  const [processing, setProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<string | null>(null);

  const fetchRepos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await githubService.getRepositories();
      setRepos(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch repositories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRepos();
  }, [fetchRepos]);

  const filteredRepos = repos.filter((repo) => {
    if (filter === 'public' && repo.private) return false;
    if (filter === 'private' && !repo.private) return false;
    if (search && !repo.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const selectedRepos = repos.filter((r) => selectedIds.has(r.id));

  const toggleSelection = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedIds.size === filteredRepos.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredRepos.map((r) => r.id)));
    }
  };

  const handleVisibilityChange = async () => {
    if (!modal.action || selectedRepos.length === 0) return;

    setProcessing(true);
    const isPrivate = modal.action === 'private';

    // Only update repos that need changing (public->private or private->public)
    const reposToUpdate = selectedRepos.filter((r) =>
      modal.action === 'private' ? !r.private : r.private
    );

    if (reposToUpdate.length === 0) {
      setProcessing(false);
      setModal({ type: null });
      return;
    }

    let successCount = 0;
    let failCount = 0;
    const errors: string[] = [];

    for (const repo of reposToUpdate) {
      setProcessingStatus(`Updating ${repo.name}...`);
      try {
        await githubService.updateVisibility(repo.full_name, isPrivate);
        successCount++;
      } catch (err) {
        failCount++;
        errors.push(`${repo.name}: ${err instanceof Error ? err.message : 'Unknown error'}`);
      }
    }

    setProcessingStatus(null);
    setProcessing(false);
    setModal({ type: null });
    setSelectedIds(new Set());

    if (failCount > 0) {
      setError(`Updated ${successCount}, failed ${failCount}: ${errors.join(', ')}`);
    }

    // Small delay to let GitHub API propagate the change
    await new Promise(resolve => setTimeout(resolve, 500));
    await fetchRepos();
  };

  const handleDelete = async () => {
    if (selectedRepos.length === 0) return;

    setProcessing(true);
    let successCount = 0;
    let failCount = 0;

    for (const repo of selectedRepos) {
      setProcessingStatus(`Deleting ${repo.name}...`);
      try {
        await githubService.deleteRepository(repo.full_name);
        successCount++;
      } catch {
        failCount++;
      }
    }

    setProcessingStatus(null);
    setProcessing(false);
    setModal({ type: null });
    setSelectedIds(new Set());

    if (failCount > 0) {
      setError(`Deleted ${successCount} repos, ${failCount} failed`);
    }

    // Small delay to let GitHub API propagate the change
    await new Promise(resolve => setTimeout(resolve, 500));
    await fetchRepos();
  };

  const publicCount = selectedRepos.filter((r) => !r.private).length;
  const privateCount = selectedRepos.filter((r) => r.private).length;

  return (
    <div className="min-h-screen bg-surface-950">
      {/* Header */}
      <header className="border-b border-surface-800 bg-surface-900/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-surface-700 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white">Git Web Admin</h1>
              <p className="text-xs text-surface-400">{user.login}</p>
            </div>
          </div>
          <button onClick={onLogout} className="btn-secondary text-sm">
            Sign Out
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        {/* Toolbar */}
        <div className="card p-4 mb-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <svg
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                  />
                </svg>
                <input
                  type="text"
                  placeholder="Search repositories..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="input-field pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setFilter('all')}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filter === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-surface-800 text-surface-300 hover:bg-surface-700'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setFilter('public')}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filter === 'public'
                    ? 'bg-green-600 text-white'
                    : 'bg-surface-800 text-surface-300 hover:bg-surface-700'
                }`}
              >
                Public
              </button>
              <button
                onClick={() => setFilter('private')}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filter === 'private'
                    ? 'bg-amber-600 text-white'
                    : 'bg-surface-800 text-surface-300 hover:bg-surface-700'
                }`}
              >
                Private
              </button>
            </div>
          </div>
        </div>

        {/* Selection Actions */}
        {selectedIds.size > 0 && (
          <div className="card p-4 mb-4 flex items-center justify-between flex-wrap gap-4">
            <div className="text-sm text-surface-300">
              <span className="font-medium text-white">{selectedIds.size}</span> selected
              {publicCount > 0 && (
                <span className="ml-2 px-2 py-0.5 bg-green-500/20 text-green-400 rounded text-xs">
                  {publicCount} public
                </span>
              )}
              {privateCount > 0 && (
                <span className="ml-2 px-2 py-0.5 bg-amber-500/20 text-amber-400 rounded text-xs">
                  {privateCount} private
                </span>
              )}
            </div>
            <div className="flex gap-2">
              {publicCount > 0 && (
                <button
                  id="btn-make-private"
                  onClick={() => setModal({ type: 'visibility', action: 'private' })}
                  className="btn-secondary text-sm flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                  </svg>
                  Make Private
                </button>
              )}
              {privateCount > 0 && (
                <button
                  id="btn-make-public"
                  onClick={() => setModal({ type: 'visibility', action: 'public' })}
                  className="btn-secondary text-sm flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 10.5V6.75a4.5 4.5 0 119 0v3.75M3.75 21.75h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H3.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                  </svg>
                  Make Public
                </button>
              )}
              <button
                id="btn-delete"
                onClick={() => setModal({ type: 'delete' })}
                className="btn-danger text-sm flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                </svg>
                Delete
              </button>
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="card p-4 mb-4 bg-red-500/10 border-red-500/30 text-red-400 flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="text-red-400 hover:text-red-300">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        {/* Repository List */}
        <div className="card overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <svg className="animate-spin w-8 h-8 mx-auto text-blue-500" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <p className="mt-4 text-surface-400">Loading repositories...</p>
            </div>
          ) : filteredRepos.length === 0 ? (
            <div className="p-8 text-center text-surface-400">
              {search ? 'No repositories match your search' : 'No repositories found'}
            </div>
          ) : (
            <>
              <div className="px-4 py-3 border-b border-surface-800 bg-surface-800/50 flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedIds.size === filteredRepos.length && filteredRepos.length > 0}
                    onChange={toggleAll}
                    className="w-4 h-4 rounded border-surface-600 bg-surface-700 text-blue-600 focus:ring-blue-500 focus:ring-offset-surface-900"
                  />
                  <span className="text-sm text-surface-300">
                    Select all ({filteredRepos.length})
                  </span>
                </label>
              </div>
              <ul className="divide-y divide-surface-800">
                {filteredRepos.map((repo) => (
                  <li
                    key={repo.id}
                    className={`px-4 py-3 hover:bg-surface-800/50 transition-colors ${
                      selectedIds.has(repo.id) ? 'bg-blue-500/10' : ''
                    }`}
                  >
                    <label className="flex items-center gap-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(repo.id)}
                        onChange={() => toggleSelection(repo.id)}
                        className="w-4 h-4 rounded border-surface-600 bg-surface-700 text-blue-600 focus:ring-blue-500 focus:ring-offset-surface-900"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <a
                            href={repo.html_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-white hover:text-blue-400 truncate"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {repo.name}
                          </a>
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-medium ${
                              repo.private
                                ? 'bg-amber-500/20 text-amber-400'
                                : 'bg-green-500/20 text-green-400'
                            }`}
                          >
                            {repo.private ? 'Private' : 'Public'}
                          </span>
                        </div>
                        {repo.description && (
                          <p className="text-sm text-surface-400 truncate mt-1">
                            {repo.description}
                          </p>
                        )}
                        <div className="flex items-center gap-4 mt-2 text-xs text-surface-500">
                          {repo.language && (
                            <span className="flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-blue-400" />
                              {repo.language}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M12 .587l3.668 7.431 8.2 1.192-5.934 5.787 1.401 8.17L12 18.896l-7.335 3.86 1.401-8.17L.132 9.21l8.2-1.192L12 .587z" />
                            </svg>
                            {repo.stargazers_count}
                          </span>
                          <span className="flex items-center gap-1">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
                            </svg>
                            {repo.forks_count}
                          </span>
                        </div>
                      </div>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </main>

      {/* Visibility Confirmation Modal */}
      <ConfirmationModal
        isOpen={modal.type === 'visibility'}
        title={`Make ${modal.action === 'private' ? 'Private' : 'Public'}`}
        message={`Are you sure you want to make ${
          modal.action === 'private' ? publicCount : privateCount
        } ${
          (modal.action === 'private' ? publicCount : privateCount) === 1
            ? 'repository'
            : 'repositories'
        } ${modal.action}?`}
        confirmLabel={processing ? processingStatus || 'Processing...' : 'Confirm'}
        variant="warning"
        onConfirm={handleVisibilityChange}
        onCancel={() => !processing && setModal({ type: null })}
        items={selectedRepos
          .filter((r) => (modal.action === 'private' ? !r.private : r.private))
          .map((r) => r.name)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={modal.type === 'delete'}
        title="Delete Repositories"
        message={`This action cannot be undone. Are you sure you want to permanently delete ${selectedRepos.length} ${
          selectedRepos.length === 1 ? 'repository' : 'repositories'
        }?`}
        confirmLabel={processing ? processingStatus || 'Processing...' : 'Delete'}
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => !processing && setModal({ type: null })}
        items={selectedRepos.map((r) => r.name)}
      />
    </div>
  );
}
