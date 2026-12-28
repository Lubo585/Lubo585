import { Building2, FolderKanban, Gem, HeartHandshake, Landmark, Settings } from 'lucide-react'
import { sumAssets } from '../lib/assets'
import { formatMoneyWhole } from '../lib/money'
import { LargeTitle, LinkRow } from '../components/apple'
import { countLabel } from '../lib/text'
import { useStore } from '../state/StoreContext'

/** Rozcestník pre telefón: sekcie, ktoré sa nezmestili do spodnej lišty. */
export function More() {
  const { data } = useStore()
  const waiting = data.thanks.filter((t) => t.sent_on === null).length
  return (
    <>
      <LargeTitle title="Viac" />
      <div className="space-y-5">
        <div className="card inset-group row-in">
          <LinkRow
            to="/podakovanie"
            icon={HeartHandshake}
            tint="linear-gradient(145deg, #ff8a5c, #d6336c)"
            title="Poďakovanie"
            detail={waiting > 0 ? `${waiting} čaká na poďakovanie` : 'Komu a za čo poďakovať'}
          />
          <LinkRow
            to="/uvery"
            icon={Landmark}
            tint="linear-gradient(145deg, #3478f6, #1b2a6b)"
            title="Úvery"
            detail={countLabel(data.loans.length, 'úver', 'úvery', 'úverov')}
          />
          <LinkRow
            to="/majetok"
            icon={Gem}
            tint="linear-gradient(145deg, #c79a3a, #7a5412)"
            title="Majetok"
            detail={
              data.assets.length > 0
                ? `${countLabel(data.assets.length, 'položka', 'položky', 'položiek')} · ${formatMoneyWhole(sumAssets(data.assets).total)}`
                : 'Budovy, autá, stroje'
            }
          />
        </div>
        <div className="card inset-group row-in" style={{ animationDelay: '60ms' }}>
          <LinkRow
            to="/projekty"
            icon={FolderKanban}
            tint="linear-gradient(145deg, #34c759, #1f7a3c)"
            title="Projekty"
            detail={countLabel(data.projects.length, 'projekt', 'projekty', 'projektov')}
          />
          <LinkRow
            to="/firmy"
            icon={Building2}
            tint="linear-gradient(145deg, #af7cf2, #5b3bb5)"
            title="Firmy"
            detail={countLabel(data.companies.length, 'firma', 'firmy', 'firiem')}
          />
        </div>
        <div className="card inset-group row-in" style={{ animationDelay: '120ms' }}>
          <LinkRow to="/nastavenia" icon={Settings} tint="linear-gradient(145deg, #8e8e93, #48484a)" title="Nastavenia" detail="Účet, koláž na pozadí, inštalácia" />
        </div>
      </div>
    </>
  )
}
