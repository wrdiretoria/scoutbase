/** One canonical normalization for numeric athlete/trainer IDs. */
export function profileIdCandidates(input:string):string[] {
  const match=input.trim().toUpperCase().match(/^(?:(MC|TR)-?)?(\d{1,5})$/)
  if(!match)return []
  const number=match[2].padStart(5,'0')
  return match[1]?[`${match[1]}-${number}`]:[number,`MC-${number}`,`TR-${number}`]
}
