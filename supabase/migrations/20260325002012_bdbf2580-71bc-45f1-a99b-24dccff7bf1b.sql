ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'virtual_admin';

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_by_admin uuid;