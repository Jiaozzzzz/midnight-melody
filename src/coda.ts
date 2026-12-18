// Last Tram: the opening orbit lasts one bar. The impact deliberately
// starts a fresh bar so a collision can never wait for the next downbeat.
export const sixteenth=2.25/16
export const beats={sit:5,perch:9,hop:11,card:13,wake:29,end:32} as const
export const coda={
  sit:beats.sit*sixteenth,
  perch:beats.perch*sixteenth,
  hop:beats.hop*sixteenth,
  card:beats.card*sixteenth,
  wake:beats.wake*sixteenth
} as const
