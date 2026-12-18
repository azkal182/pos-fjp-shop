import { Construction } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { PageWrapper } from "@/components/layout/PageWrapper"

interface PlaceholderPageProps {
  title: string
  description?: string
  sprint?: string
}

export function PlaceholderPage({
  title,
  description,
  sprint,
}: PlaceholderPageProps) {
  return (
    <PageWrapper title={title}>
      <Empty className="min-h-[400px] border">
        <EmptyHeader>
          <EmptyMedia variant="icon" className="size-12 rounded-2xl">
            <Construction className="size-6" />
          </EmptyMedia>
          <EmptyTitle className="text-base">{title}</EmptyTitle>
          <EmptyDescription>
            {description ?? "Halaman ini sedang dalam pengembangan."}
          </EmptyDescription>
        </EmptyHeader>
        {sprint && (
          <EmptyContent>
            <Badge variant="outline">{sprint}</Badge>
          </EmptyContent>
        )}
      </Empty>
    </PageWrapper>
  )
}
