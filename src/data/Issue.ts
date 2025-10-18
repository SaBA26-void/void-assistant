import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IGithubIssueSchema extends Document {
  number: number;
  repo: string;
  title: string;
  body: string;
  labels: string[];
  suggestedLabels?: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

const GithubIssueSchema = new Schema<IGithubIssueSchema>(
  {
    number: { type: Number, required: true, index: true },
    repo: { type: String, required: true, index: true },
    title: { type: String, required: true, index: true },
    body: { type: String, required: true, index: true },
    labels: { type: [String], default: [] },
    suggestedLabels: { type: [String], default: [] },
  },
  {
    timestamps: true,
    collection: 'github_issues',
  }
);

const modelName = 'GithubIssue';

let GithubIssue: Model<IGithubIssueSchema>;
try {
  GithubIssue = mongoose.model<IGithubIssueSchema>(modelName);
} catch {
  GithubIssue = mongoose.model<IGithubIssueSchema>(modelName, GithubIssueSchema);
}

export default GithubIssue;
