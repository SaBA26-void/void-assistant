import type { NextApiRequest, NextApiResponse } from "next";
import mongoose from "mongoose";
import GithubIssue from "@/data/Issue";

type FetchNewIssuesRequest = {
  number: string;
  repo: string;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method === 'POST') {
    return await tagIssue(req, res);
  }
}

async function tagIssue(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  const payload = JSON.parse(req.body) as FetchNewIssuesRequest;

  if (!payload?.number || !payload?.repo) {
    return res.status(400).json({ error: 'invalid data' });
  }

  const mongoUri = process.env.MONGODB_URI || '';
  await mongoose.connect(mongoUri);

  const issue = await GithubIssue.findOne({
    number: payload.number,
    repo: payload.repo,
  });

  if (!issue) {
    throw new Error('issue not found');
  }

  const response = await fetch(`http://localhost:11434/api/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'deepseek-coder-v2:16b',
      messages: [
        {
          role: 'user',
          content: `Given the following GitHub issue description: ${issue.body}`,
        },
      ],
      prompt: `Suggest the most appropriate labels from the following list: ${issue.labels.join(', ')}`,
      format: {
        type: 'object',
        properties: {
          tags: {
            type: 'array',
            items: { type: 'string'}
          },
        },
        required: ['tags'],
      },
      stream: false,
    }),
  })
  .then(r => r.json());

  const suggestedTags = JSON.parse(response.response).tags as string[];

  issue.suggestedLabels = suggestedTags;
  await issue.save();

  const issues = await GithubIssue.find({ repo: payload.repo });

  return res.status(200).json(issues);
}
