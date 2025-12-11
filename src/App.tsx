import { useState } from 'react';
import type { GitHubUser } from './types';
import { AuthScreen } from './components/AuthScreen';
import { RepoList } from './components/RepoList';
import { githubService } from './services/github';

function App() {
  const [user, setUser] = useState<GitHubUser | null>(null);

  const handleLogout = () => {
    githubService.clearToken();
    setUser(null);
  };

  if (!user) {
    return <AuthScreen onAuthenticated={setUser} />;
  }

  return <RepoList user={user} onLogout={handleLogout} />;
}

export default App;
