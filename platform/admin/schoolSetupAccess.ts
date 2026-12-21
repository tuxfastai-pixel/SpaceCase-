type SchoolAuthority = { id: string; principal?: boolean };
export function canEditSchoolSetup(schools: readonly SchoolAuthority[], schoolId: string) {
  return schools.some(school => school.id === schoolId && school.principal === true);
}
