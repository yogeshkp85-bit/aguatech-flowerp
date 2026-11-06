-- AGUA-SALES AI / OmniFlow AI
-- PostgreSQL starter schema (multi-tenant foundation)
-- Draft for MVP architecture review. Apply through migrations, not manually in production.
-- All business records carry tenant_id. Application must set app.tenant_id per request.
-- RLS policies below are an additional isolation layer, not a replacement for API authorization.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','trial','closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE app_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  phone TEXT,
  password_hash TEXT, -- Prefer managed identity/OIDC; never store plaintext passwords.
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','invited','disabled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE tenant_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('tenant_admin','sales_manager','salesperson','sales_engineer','quotation_approver','viewer')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, user_id)
);

CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  industry TEXT,
  website TEXT,
  billing_address JSONB NOT NULL DEFAULT '{}'::jsonb,
  shipping_address JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, id)
);

CREATE TABLE customer_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL,
  full_name TEXT NOT NULL,
  designation TEXT,
  email TEXT,
  phone TEXT,
  preferred_channel TEXT CHECK (preferred_channel IN ('whatsapp','email','phone','none')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id, customer_id) REFERENCES customers(tenant_id, id) ON DELETE CASCADE,
  UNIQUE (tenant_id, id)
);

CREATE TABLE product_families (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  ownership_type TEXT NOT NULL DEFAULT 'unknown'
    CHECK (ownership_type IN ('aepl_manufactured','partner_oem','resold','unknown')),
  brand_name TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, name),
  UNIQUE (tenant_id, id)
);

CREATE TABLE product_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  family_id UUID NOT NULL,
  model_code TEXT,
  model_name TEXT NOT NULL,
  brand_name TEXT,
  ownership_type TEXT NOT NULL DEFAULT 'unknown'
    CHECK (ownership_type IN ('aepl_manufactured','partner_oem','resold','unknown')),
  lifecycle_status TEXT NOT NULL DEFAULT 'unverified'
    CHECK (lifecycle_status IN ('active','discontinued','unverified')),
  approval_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (approval_status IN ('draft','under_review','approved','rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id, family_id) REFERENCES product_families(tenant_id, id),
  UNIQUE (tenant_id, id)
);
CREATE UNIQUE INDEX product_models_code_uq
  ON product_models(tenant_id, model_code) WHERE model_code IS NOT NULL;

CREATE TABLE product_specifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  model_id UUID NOT NULL,
  spec_key TEXT NOT NULL,
  spec_value TEXT NOT NULL,
  unit TEXT,
  source_type TEXT NOT NULL DEFAULT 'catalogue'
    CHECK (source_type IN ('catalogue','datasheet','engineering_confirmation','manual_entry')),
  confidence_status TEXT NOT NULL DEFAULT 'needs_verification'
    CHECK (confidence_status IN ('needs_verification','confirmed_by_aepl','not_readable','superseded')),
  source_document_id UUID,
  source_page INTEGER,
  approved_by UUID REFERENCES app_users(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id, model_id) REFERENCES product_models(tenant_id, id)
);

CREATE TABLE knowledge_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  document_type TEXT NOT NULL CHECK (document_type IN ('catalogue','datasheet','drawing','manual','price_list','warranty','other')),
  storage_key TEXT NOT NULL,
  version_label TEXT,
  approval_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (approval_status IN ('pending','approved','rejected','archived')),
  uploaded_by UUID REFERENCES app_users(id),
  approved_by UUID REFERENCES app_users(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, id)
);

ALTER TABLE product_specifications
  ADD CONSTRAINT product_specs_document_fk
  FOREIGN KEY (tenant_id, source_document_id)
  REFERENCES knowledge_documents(tenant_id, id);

CREATE TABLE lead_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  source_name TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('indiamart','tradeindia','website','email','whatsapp','phone','manual','other')),
  external_account_ref TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, source_name),
  UNIQUE (tenant_id, id)
);

CREATE TABLE leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  customer_id UUID,
  contact_id UUID,
  source_id UUID,
  external_lead_id TEXT,
  subject TEXT,
  original_enquiry TEXT NOT NULL,
  product_family_id UUID,
  assigned_to UUID REFERENCES app_users(id),
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new','contact_pending','contacted','responded','requirement_gathering','qualified','catalogue_shared','quotation_pending','quotation_sent','negotiation','won','lost','follow_up')),
  purchase_timeline TEXT,
  quantity NUMERIC(12,2),
  quantity_unit TEXT,
  lead_score INTEGER CHECK (lead_score BETWEEN 0 AND 100),
  lost_reason TEXT,
  next_action_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id, customer_id) REFERENCES customers(tenant_id, id),
  FOREIGN KEY (tenant_id, contact_id) REFERENCES customer_contacts(tenant_id, id),
  FOREIGN KEY (tenant_id, source_id) REFERENCES lead_sources(tenant_id, id),
  FOREIGN KEY (tenant_id, product_family_id) REFERENCES product_families(tenant_id, id),
  UNIQUE (tenant_id, id)
);
CREATE UNIQUE INDEX leads_external_source_uq
  ON leads(tenant_id, source_id, external_lead_id)
  WHERE external_lead_id IS NOT NULL;
CREATE INDEX leads_status_next_action_idx ON leads(tenant_id, status, next_action_at);
CREATE INDEX leads_assigned_created_idx ON leads(tenant_id, assigned_to, created_at DESC);

CREATE TABLE lead_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL,
  field_key TEXT NOT NULL,
  field_label TEXT NOT NULL,
  field_value TEXT,
  unit TEXT,
  is_required BOOLEAN NOT NULL DEFAULT false,
  confirmation_status TEXT NOT NULL DEFAULT 'unconfirmed'
    CHECK (confirmation_status IN ('unconfirmed','customer_confirmed','sales_verified','engineering_verified')),
  captured_from TEXT NOT NULL DEFAULT 'conversation'
    CHECK (captured_from IN ('conversation','manual','document','ai_extraction')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id, lead_id) REFERENCES leads(tenant_id, id) ON DELETE CASCADE,
  UNIQUE (tenant_id, lead_id, field_key)
);

CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp','email','website_chat','phone_note','internal')),
  external_thread_id TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed','waiting_customer','waiting_internal')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_message_at TIMESTAMPTZ,
  FOREIGN KEY (tenant_id, lead_id) REFERENCES leads(tenant_id, id) ON DELETE CASCADE,
  UNIQUE (tenant_id, id)
);

CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  conversation_id UUID NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('inbound','outbound','internal')),
  sender_type TEXT NOT NULL CHECK (sender_type IN ('customer','salesperson','ai','system')),
  body TEXT NOT NULL,
  external_message_id TEXT,
  ai_generated BOOLEAN NOT NULL DEFAULT false,
  approved_by UUID REFERENCES app_users(id),
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id, conversation_id) REFERENCES conversations(tenant_id, id) ON DELETE CASCADE
);
CREATE INDEX messages_conversation_time_idx ON messages(tenant_id, conversation_id, created_at);

CREATE TABLE communication_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  contact_id UUID NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp','email','sms','phone')),
  consent_status TEXT NOT NULL CHECK (consent_status IN ('granted','withdrawn','unknown')),
  evidence TEXT,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id, contact_id) REFERENCES customer_contacts(tenant_id, id) ON DELETE CASCADE,
  UNIQUE (tenant_id, contact_id, channel)
);

CREATE TABLE follow_up_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL,
  assigned_to UUID REFERENCES app_users(id),
  task_type TEXT NOT NULL DEFAULT 'follow_up'
    CHECK (task_type IN ('call','email','whatsapp','meeting','send_catalogue','collect_details','internal_review','follow_up')),
  title TEXT NOT NULL,
  due_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','completed','cancelled','overdue')),
  completion_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  FOREIGN KEY (tenant_id, lead_id) REFERENCES leads(tenant_id, id) ON DELETE CASCADE
);
CREATE INDEX followups_due_idx ON follow_up_tasks(tenant_id, status, due_at);

CREATE TABLE quotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL,
  quotation_number TEXT NOT NULL,
  version_number INTEGER NOT NULL DEFAULT 1,
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  subtotal NUMERIC(14,2),
  tax_total NUMERIC(14,2),
  grand_total NUMERIC(14,2),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','pending_approval','approved','sent','revised','accepted','rejected','expired')),
  valid_until DATE,
  prepared_by UUID REFERENCES app_users(id),
  approved_by UUID REFERENCES app_users(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id, lead_id) REFERENCES leads(tenant_id, id),
  UNIQUE (tenant_id, quotation_number, version_number),
  UNIQUE (tenant_id, id)
);

CREATE TABLE quotation_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  quotation_id UUID NOT NULL,
  model_id UUID,
  description TEXT NOT NULL,
  quantity NUMERIC(12,2) NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(14,2),
  tax_rate NUMERIC(6,3),
  line_total NUMERIC(14,2),
  FOREIGN KEY (tenant_id, quotation_id) REFERENCES quotations(tenant_id, id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id, model_id) REFERENCES product_models(tenant_id, id)
);

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES app_users(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tenant isolation: set app.tenant_id after authenticating the user and resolving membership.
-- Apply RLS to every tenant-owned table. Extend this list when new tenant-owned tables are added.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'tenant_memberships','customers','customer_contacts','product_families','product_models',
    'product_specifications','knowledge_documents','lead_sources','leads','lead_requirements',
    'conversations','messages','communication_consents','follow_up_tasks','quotations',
    'quotation_items','audit_logs'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I USING (tenant_id = nullif(current_setting(''app.tenant_id'', true), )::uuid) WITH CHECK (tenant_id = nullif(current_setting(app.tenant_id, true), )::uuid)',
      t
    );
  END LOOP;
END $$;

-- IMPORTANT IMPLEMENTATION NOTES:
-- 1) Use a non-owner application DB role; table owners can bypass RLS unless FORCE ROW LEVEL SECURITY is enabled.
-- 2) Set app.tenant_id transaction-locally (SET LOCAL) only after checking authenticated membership.
-- 3) Keep AI-generated content in draft until business rules and human approval permit sending.
-- 4) Never let the AI invent prices, stock, delivery promises, warranty or unapproved technical specifications.
-- 5) Add migrations, automated tests, backups, secrets management and audit review before production.
