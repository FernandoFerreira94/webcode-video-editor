import { createProjectStore, ProjectError } from '../../src/project/store';

const store = createProjectStore(process.cwd());

export { ProjectError };
export type ProjectSummary = Awaited<ReturnType<typeof store.list>>[number];

export const listProjects = store.list;
export const readProject = store.read;
export const projectMtime = store.mtime;
export const writeProject = store.write;
export const copyProject = store.copy;
