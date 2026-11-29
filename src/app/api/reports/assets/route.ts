import { type NextRequest } from "next/server"
import { withHandler } from "@/lib/api-handler"
import { successResponse } from "@/lib/api-response"
import { getAssetReport } from "@/features/reports/services/report.service"

export const GET = withHandler(async (req: NextRequest) => {
  const onlyActiveParam = req.nextUrl.searchParams.get("onlyActive")
  const onlyActive = onlyActiveParam !== "false"
  const data = await getAssetReport(onlyActive)
  return successResponse(data)
})
