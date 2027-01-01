import { createClient } from "./supabase/server";

// Database types (snake_case from Supabase)
export interface ProjectDB {
  id: string;
  slug: string | null;
  title: string;
  description: string;
  short_description: string;
  logo_path: string;
  logo_url: string | null;
  preview_image: string | null;
  technologies: string[];
  git_url: string;
  live_url: string | null;
  docs_url: string | null;
  framework: string | null;
  featured: boolean;
  order_index: number | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectJourneyStepDB {
  id: string;
  project_id: string;
  title: string;
  description: string;
  img_url: string | null;
  step_order: number;
  created_at: string;
}

// Frontend types (camelCase for TypeScript)
export interface Project {
  id: string;
  slug: string | null;
  title: string;
  description: string;
  shortDescription: string;
  logoPath: string;
  logoUrl: string | null;
  previewImage: string | null;
  technologies: string[];
  gitUrl: string;
  liveUrl: string | null;
  docsUrl: string | null;
  framework: string | null;
  featured: boolean;
  orderIndex: number | null;
  createdAt: string;
  updatedAt: string;
  projectJourney?: ProjectJourneyStep[];
}

export interface ProjectJourneyStep {
  id: string;
  projectId: string;
  title: string;
  description: string;
  imgUrl: string | null;
  stepOrder: number;
  createdAt: string;
}

// AIDEV-NOTE: utfs.io serves these SVGs as application/octet-stream with
// nosniff. Remove each override when its database images work in browsers.
const imageOverrides = new Map([
  ["cantaloupe-ai", "/images/projects/cantaloupe-ai.svg"],
  ["ofektive-fitness", "/images/projects/ofektive-fitness.svg"],
  ["gvi-mvp", "/images/projects/gvi-mvp.svg"],
  ["sharon-fitness", "/images/projects/sharon-fitness.svg"],
]);

// Mappers
function mapProjectFromDB(dbProject: ProjectDB, journeySteps?: ProjectJourneyStepDB[]): Project {
  const imageOverride = dbProject.slug ? imageOverrides.get(dbProject.slug) : null;
  return {
    id: dbProject.id,
    slug: dbProject.slug,
    title: dbProject.title,
    description: dbProject.description,
    shortDescription: dbProject.short_description,
    logoPath: dbProject.logo_path,
    logoUrl: imageOverride ?? dbProject.logo_url,
    previewImage: imageOverride ?? dbProject.preview_image,
    technologies: dbProject.technologies,
    gitUrl: dbProject.git_url,
    liveUrl: dbProject.live_url,
    docsUrl: dbProject.docs_url,
    framework: dbProject.framework,
    featured: dbProject.featured,
    orderIndex: dbProject.order_index,
    createdAt: dbProject.created_at,
    updatedAt: dbProject.updated_at,
    projectJourney: journeySteps?.map(mapJourneyStepFromDB),
  };
}

function mapJourneyStepFromDB(dbStep: ProjectJourneyStepDB): ProjectJourneyStep {
  return {
    id: dbStep.id,
    projectId: dbStep.project_id,
    title: dbStep.title,
    description: dbStep.description,
    imgUrl: dbStep.img_url,
    stepOrder: dbStep.step_order,
    createdAt: dbStep.created_at,
  };
}

export async function getAllProjects(): Promise<Project[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('order_index', { ascending: true });

    if (error) throw error;
    return (data || []).map((dbProject: ProjectDB) => mapProjectFromDB(dbProject));
  } catch (error) {
    console.error("Error fetching projects:", error);
    throw error;
  }
}

export async function getProjectBySlugOrId(slugOrId: string): Promise<Project | null> {
  // Try slug first, fall back to id
  const project = await getProjectBySlug(slugOrId);
  if (project) return project;
  return getProjectById(slugOrId);
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  try {
    const supabase = await createClient();
    const { data: projectData, error: projectError } = await supabase
      .from('projects')
      .select('*')
      .eq('slug', slug)
      .single();

    if (projectError) {
      // No row, or text Postgres cannot hold (class 22): no such project.
      if (projectError.code === 'PGRST116' || projectError.code?.startsWith('22')) return null;
      throw projectError;
    }

    const { data: journeyData, error: journeyError } = await supabase
      .from('project_journey_steps')
      .select('*')
      .eq('project_id', projectData.id)
      .order('step_order', { ascending: true });

    if (journeyError) throw journeyError;
    return mapProjectFromDB(projectData as ProjectDB, journeyData as ProjectJourneyStepDB[]);
  } catch (error) {
    // AIDEV-NOTE: Do not return null here. Null now means a 404, and a database
    // outage must not tell search engines that the project is gone.
    console.error(`Error fetching project with slug ${slug}:`, error);
    throw error;
  }
}

export async function getProjectById(id: string): Promise<Project | null> {
  // Reject non-UUID strings early — avoids Postgres "invalid input syntax for type uuid" errors
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(id)) return null;

  try {
    const supabase = await createClient();

    // Fetch project
    const { data: projectData, error: projectError } = await supabase
      .from('projects')
      .select('*')
      .eq('id', id)
      .single();

    if (projectError) {
      if (projectError.code === 'PGRST116') {
        // Not found
        return null;
      }
      throw projectError;
    }

    // Fetch journey steps
    const { data: journeyData, error: journeyError } = await supabase
      .from('project_journey_steps')
      .select('*')
      .eq('project_id', id)
      .order('step_order', { ascending: true });

    if (journeyError) throw journeyError;

    return mapProjectFromDB(projectData as ProjectDB, journeyData as ProjectJourneyStepDB[]);
  } catch (error) {
    console.error(`Error fetching project with id ${id}:`, error);
    throw error;
  }
}

export async function getProjectJourneySteps(projectId: string): Promise<ProjectJourneyStep[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('project_journey_steps')
      .select('*')
      .eq('project_id', projectId)
      .order('step_order', { ascending: true });

    if (error) throw error;
    return (data || []).map((dbStep: ProjectJourneyStepDB) => mapJourneyStepFromDB(dbStep));
  } catch (error) {
    console.error(`Error fetching journey steps for project ${projectId}:`, error);
    throw error;
  }
}
