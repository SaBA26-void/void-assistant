import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IGithubRepository extends Document {
  full_name: string;
  labels: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

const GithubRepositorySchema = new Schema<IGithubRepository>(
  {
    full_name: { type: String, required: true, index: true },
    labels: { type: [String], default: [] },
  },
  {
    timestamps: true,
    collection: 'github_repositories',
  }
);

GithubRepositorySchema.index({ owner: 1, name: 1 });

const modelName = 'GithubRepository';

let GithubRepository: Model<IGithubRepository>;
try {
  GithubRepository = mongoose.model<IGithubRepository>(modelName);
} catch {
  GithubRepository = mongoose.model<IGithubRepository>(modelName, GithubRepositorySchema);
}

export default GithubRepository;
