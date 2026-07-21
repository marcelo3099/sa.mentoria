-- Criar banco de dados mentoria_sa
CREATE DATABASE mentoria_sa
  WITH
  ENCODING = 'UTF8'
  LC_COLLATE = 'pt_BR.UTF-8'
  LC_CTYPE = 'pt_BR.UTF-8'
  TEMPLATE = template0;

-- Conectar ao banco criado
\c mentoria_sa

-- Criar schema público (já vem por padrão)
CREATE SCHEMA IF NOT EXISTS public;

-- Definir permissões
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;

COMMENT ON SCHEMA public IS 'Standard public schema';
