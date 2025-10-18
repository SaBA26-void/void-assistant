import { IGithubIssueSchema } from '@/data/Issue';
import { IGithubRepository } from '@/data/Repository';
import { useEffect, useState } from 'react';

export default function Home() {
  const [reponame, setReponame] = useState('facebook/react');
  const [githubRepo, setGithubRepo] = useState<null | IGithubRepository>(null);
  const [issues, setIssues] = useState<IGithubIssueSchema[]>([]);

  const handleGoClick = async () => {
    const githubRepo = await fetch('/api/repos', {
      method: 'POST',
      body: JSON.stringify({ full_name: reponame }),
    })
      .then(r => r.json());

    setGithubRepo(await githubRepo as IGithubRepository);
  };

  useEffect(() => {
    fetch('/api/issues', {
      method: 'POST',
      body: JSON.stringify({ full_name: githubRepo?.full_name }),
    })
      .then(r => r.json())
      .then(setIssues);
  }, [githubRepo?.full_name]);

  const tagIssue = (repo: string, number: number) => {
    fetch('/api/tag-issue', {
      method: 'POST',
      body: JSON.stringify({ repo, number }),
    })
      .then(r => r.json())
      .then(setIssues);
  }

  return (
    <div>
      <input type="text" value={reponame} onChange={(e) => setReponame(e.target.value)} />
      <button onClick={handleGoClick}>Go!</button>
      {githubRepo ? (
        <h2>{githubRepo.full_name}</h2>
      ) : null}
      {issues.length > 0 ? (
        <div>
          <h3>Issues:</h3>
          <div>
            {issues.map(issue => (
              <div key={issue.number} style={{ border: '1px solid red', margin: '20px' }}>
                <h4>{issue.title}</h4>
                <p>Labels: {issue.labels.join(', ')}</p>
                <p>Suggested labels: {issue.suggestedLabels?.join(', ')}</p>
                <button onClick={() => tagIssue(githubRepo?.full_name || '', issue.number)}>Suggest tags</button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
