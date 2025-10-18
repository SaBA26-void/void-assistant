import type { NextApiRequest, NextApiResponse } from "next";
import mongoose from "mongoose";
import GithubRepository, { IGithubRepository } from "@/data/Repository";

type RepoRequest = {
  full_name: string;
};

type ApiError = { error: string };
type ApiRepo = IGithubRepository;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ApiRepo | ApiRepo[] | ApiError>,
) {
  if (req.method === 'POST') {
    return await saveRepository(req, res);
  }

  if (req.method === 'GET') {
    return await getRepositories(req, res);
  }
}

async function saveRepository(
  req: NextApiRequest,
  res: NextApiResponse<ApiRepo | ApiRepo[] | ApiError>,
) {
  const payload = JSON.parse(req.body) as RepoRequest;

  if (!payload?.full_name) {
    return res.status(400).json({ error: 'repo name is required' });
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    return res.status(500).json({ error: 'Internal server error' });
  }

  const githubRepo = await fetch(`https://api.github.com/repos/${payload.full_name}`, {
    headers: {
      'Authorization': `token ${process.env.GITHUB_TOKEN}`,
    },
  })
    .then(r => r.json());

  const labels = await fetch(`https://api.github.com/repos/${payload.full_name}/labels`, {
    headers: {
      'Authorization': 'token ' + process.env.GITHUB_TOKEN,
    },
  })
    .then(r => r.json())
    .then(data => {
      return data.map(({ name }: { name: string }) => name);
    });

  await mongoose.connect(mongoUri);
  const doc = await GithubRepository.findOneAndUpdate(
    {
      full_name: githubRepo.full_name,
      labels,
    },
    {
      $set: {
        full_name: githubRepo.full_name,
      }
    },
    { upsert: true, new: true },
  );

  return res.status(200).json(doc as ApiRepo);
}

async function getRepositories(
  req: NextApiRequest,
  res: NextApiResponse<ApiRepo | ApiRepo[] | ApiError>,
) {
  await mongoose.connect(process.env.MONGODB_URI || '');
  const docs = await GithubRepository.find();

  return res.status(200).json(docs as ApiRepo[]);
}
