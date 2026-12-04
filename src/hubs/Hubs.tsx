import Market from './Market'
import Talent from './Talent'
import Facilities from './Facilities'
import Awards from './Awards'
import Records from './Records'
import type { HubProps } from './shared'
import './hubs.css'

const screens = { market: Market, talent: Talent, facilities: Facilities, awards: Awards, records: Records }
export default function Hubs({ page, ...props }: HubProps & { page: keyof typeof screens }) {
  const Screen = screens[page]
  return (
    <div className="hub-screen">
      <Screen {...props} />
    </div>
  )
}
