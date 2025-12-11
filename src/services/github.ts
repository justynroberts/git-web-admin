import type { Repository, GitHubUser } from '../types';

const BASE_URL = 'https://api.github.com';

class GitHubService {
  private token: string | null = null;

  setToken(token: string) {
    this.token = token;
  }

  clearToken() {
    this.token = null;
  }

  private getHeaders(): HeadersInit {
    if (!this.token) {
      throw new Error('No authentication token set');
    }
    return {
      'Authorization': `Bearer ${this.token}`,
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };
  }

  async validateToken(): Promise<GitHubUser> {
    const response = await fetch(`${BASE_URL}/user`, {
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Invalid token');
      }
      throw new Error(`Failed to validate token: ${response.statusText}`);
    }

    return response.json();
  }

  async getRepositories(): Promise<Repository[]> {
    const allRepos: Repository[] = [];
    let page = 1;
    const perPage = 100;

    while (true) {
      const response = await fetch(
        `${BASE_URL}/user/repos?per_page=${perPage}&page=${page}&sort=updated&affiliation=owner&_t=${Date.now()}`,
        {
          headers: this.getHeaders(),
          cache: 'no-store'
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch repositories: ${response.statusText}`);
      }

      const repos: Repository[] = await response.json();
      allRepos.push(...repos);

      if (repos.length < perPage) {
        break;
      }
      page++;
    }

    return allRepos;
  }

  async updateVisibility(repoFullName: string, isPrivate: boolean): Promise<Repository> {
    const response = await fetch(`${BASE_URL}/repos/${repoFullName}`, {
      method: 'PATCH',
      headers: {
        ...this.getHeaders(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ private: isPrivate }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `Failed to update visibility: ${response.statusText}`);
    }

    return response.json();
  }

  async deleteRepository(repoFullName: string): Promise<void> {
    const response = await fetch(`${BASE_URL}/repos/${repoFullName}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `Failed to delete repository: ${response.statusText}`);
    }
  }
}

export const githubService = new GitHubService();
