-- Optional SpaceCase communication thumbnail; PEOS remains canonical identity.
CREATE SCHEMA IF NOT EXISTS school_contacts;
CREATE TABLE school_contacts.photos (
 owner_person_id text PRIMARY KEY CHECK(length(owner_person_id) BETWEEN 1 AND 200),
 revision integer NOT NULL CHECK(revision BETWEEN 1 AND 2147483647),
 jpeg bytea CHECK(jpeg IS NULL OR octet_length(jpeg) BETWEEN 1 AND 102400),
 consent_version text CHECK((jpeg IS NULL AND consent_version IS NULL) OR (jpeg IS NOT NULL AND consent_version IS NOT NULL AND consent_version='school-contacts-v1')),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE school_contacts.photo_events (
 id uuid PRIMARY KEY, owner_person_id text NOT NULL, revision integer NOT NULL,
 action text NOT NULL CHECK(action IN ('SHARE','REMOVE')), created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(owner_person_id,revision)
);
REVOKE ALL ON SCHEMA school_contacts FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA school_contacts FROM PUBLIC;
DO U&'BEGIN IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname=''spacecase_runtime'') THEN
 GRANT USAGE ON SCHEMA school_contacts TO spacecase_runtime\003B
 GRANT SELECT,INSERT,UPDATE ON school_contacts.photos TO spacecase_runtime\003B
 GRANT SELECT,INSERT ON school_contacts.photo_events TO spacecase_runtime\003B
 END IF\003B END\003B';
