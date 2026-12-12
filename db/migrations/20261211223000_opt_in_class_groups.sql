CREATE SCHEMA school_groups;
CREATE TABLE school_groups.groups(id uuid PRIMARY KEY,school_id uuid NOT NULL,class_id uuid NOT NULL,title text NOT NULL CHECK(length(title) BETWEEN 1 AND 160),school_name text NOT NULL,class_name text NOT NULL,creator text NOT NULL,request_id uuid NOT NULL,digest text NOT NULL,closed boolean NOT NULL DEFAULT false,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(creator,request_id));
CREATE TABLE school_groups.members(group_id uuid NOT NULL REFERENCES school_groups.groups(id),person_id text NOT NULL,revision integer NOT NULL CHECK(revision>0),joined boolean NOT NULL,share_photo boolean NOT NULL,consent_version text CHECK(consent_version IS NULL OR consent_version='group-visible-v1'),name text NOT NULL,updated_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(group_id,person_id));
CREATE TABLE school_groups.messages(id uuid PRIMARY KEY,group_id uuid NOT NULL REFERENCES school_groups.groups(id),author text NOT NULL,request_id uuid NOT NULL,body text NOT NULL CHECK(length(body) BETWEEN 1 AND 2000),sender jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),sequence bigint GENERATED ALWAYS AS IDENTITY,UNIQUE(group_id,author,request_id));
CREATE TABLE school_groups.events(id uuid PRIMARY KEY,group_id uuid NOT NULL REFERENCES school_groups.groups(id),actor text NOT NULL,request_id uuid NOT NULL,action text NOT NULL,digest text NOT NULL,response jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(group_id,actor,request_id));
REVOKE ALL ON SCHEMA school_groups FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA school_groups FROM PUBLIC;
DO U&'BEGIN IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname=''spacecase_runtime'') THEN
 GRANT USAGE ON SCHEMA school_groups TO spacecase_runtime\003B
 GRANT SELECT,INSERT,UPDATE ON school_groups.groups,school_groups.members TO spacecase_runtime\003B
 GRANT SELECT,INSERT ON school_groups.messages,school_groups.events TO spacecase_runtime\003B
 GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA school_groups TO spacecase_runtime\003B
 END IF\003B END\003B';
CREATE TABLE school_groups.reads(group_id uuid NOT NULL REFERENCES school_groups.groups(id),person_id text NOT NULL,through_sequence bigint NOT NULL CHECK(through_sequence>=0),PRIMARY KEY(group_id,person_id));
REVOKE ALL ON school_groups.reads FROM PUBLIC;
DO U&'BEGIN IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname=''spacecase_runtime'') THEN GRANT SELECT,INSERT,UPDATE ON school_groups.reads TO spacecase_runtime\003B END IF\003B END\003B';
