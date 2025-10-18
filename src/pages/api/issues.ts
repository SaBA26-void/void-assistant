import type { NextApiRequest, NextApiResponse } from "next";
import mongoose from "mongoose";
import GithubRepository, { IGithubRepository } from "@/data/Repository";
import GithubIssue from "@/data/Issue";

type FetchNewIssuesRequest = {
  full_name: string;
};

type ApiError = { error: string };
type ApiRepo = IGithubRepository;

interface GithubApiIssue {
  number: number;
  repo: string;
  title: string;
  body: string;
  labels: Array<{ name: string }>;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ApiRepo | ApiRepo[] | ApiError>,
) {
  if (req.method === 'POST') {
    return await fetchNewIssuesForRepository(req, res);
  }
}

async function fetchNewIssuesForRepository(
  req: NextApiRequest,
  res: NextApiResponse<ApiRepo | ApiRepo[] | ApiError>,
) {
  const payload = JSON.parse(req.body) as FetchNewIssuesRequest;

  if (!payload?.full_name) {
    return res.status(400).json({ error: 'repo name is required' });
  }

  const mongoUri = process.env.MONGODB_URI || '';
  await mongoose.connect(mongoUri);

  if (!mongoUri) {
    return res.status(500).json({ error: 'Internal server error' });
  }

  const repoExists = await GithubRepository.findOne({ full_name: payload.full_name });

  if (!repoExists?.id) {
    throw new Error('repository not found');
  }

  const issues = await fetch(`https://api.github.com/repos/${payload.full_name}/issues`, {
    headers: {
      'Authorization': `token ${process.env.GITHUB_TOKEN}`,
    },
  })
    .then(r => r.json());

  issues.map(async (issue: GithubApiIssue) => {
    await GithubIssue.findOneAndUpdate(
      {
        repo: payload.full_name,
        number: issue.number,
      },
      {
        $set: {
          title: issue.title,
          body: issue.body,
          labels: issue.labels.map((label: { name: string }) => label.name),
        }
      },
      { upsert: true, new: true },
    );
  });

  const issuesInDb = await GithubIssue.find({ repo: payload.full_name }) as unknown as ApiRepo[]

  return res.status(200).json(issuesInDb);
}
