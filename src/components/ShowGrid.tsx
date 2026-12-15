import { ShowCard } from '@/components/ShowCard'
import type { Show } from '@/types/show'


export function ShowGrid({ shows }: { shows: Show[] }) {
  return (
    <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {shows.map((show) => (
        <li key={show.id}>
          <ShowCard show={show} />
        </li>
      ))}
    </ul>
  )
}
