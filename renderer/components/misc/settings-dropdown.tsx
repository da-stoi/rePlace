import React from 'react'
import { BookImage, Settings, Wrench } from 'lucide-react'
import { Button } from '../ui/button'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuItem
} from '../ui/dropdown-menu'
import { useRouter } from 'next/navigation'

export default function SettingsDropdown({
  className
}: {
  className?: string
}) {
  const router = useRouter()
  const navigate = (path: string) => {
    router.push(path)
  }

  return (
    <div className={className}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="absolute top-5 right-5">
            <Wrench />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onClick={() => navigate('/screen-manager')}>
            <BookImage />
            Screen Manager
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => navigate('/settings')}>
            <Settings />
            Settings
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
