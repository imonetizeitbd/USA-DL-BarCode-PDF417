import { STATE_LIST, toStateSchema } from "@/lib/stateProfiles";

export async function GET() {
  return Response.json(
    {
      count: STATE_LIST.length,
      syntheticTestDataOnly: true,
      jurisdictions: STATE_LIST.map(toStateSchema),
    },
    { headers: { "Cache-Control": "public, max-age=3600" } },
  );
}
