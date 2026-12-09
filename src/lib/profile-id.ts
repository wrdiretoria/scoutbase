/** One canonical normalization for numeric athlete/trainer IDs. */
export function profileIdCandidates(input:string):string[] {
  const match=input.trim().toUpperCase().match(/^(?:(MC|TR)-?)?(\d{1,5})$/)
  if(!match)return []
  const number=match[2].padStart(5,'0')
  return match[1]?[`${match[1]}-${number}`]:[number,`MC-${number}`,`TR-${number}`]
}

/** Display only: existing trainer-card rule, minimum two digits. */
export function displayTrainerId(value:string|null|undefined):string {
  if(!value)return '—'
  const raw=value.replace(/^TR-/i,'')
  return /^\d+$/.test(raw)?raw.replace(/^0+(?=\d)/,'').padStart(2,'0'):raw
}

/** Route recent registrations to the correct kind of public profile. */
export function publicProfileHref(id: string, profileId: string | null | undefined): string {
  if (/^TR-/i.test(profileId ?? '')) return `/treinador/${id}`
  if (/^(?:MC-)?\d{1,5}$/i.test(profileId ?? '')) return `/jogador/${id}`
  return '/feed'
}
