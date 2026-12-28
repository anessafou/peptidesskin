import {hydrate} from 'preact'
import Site from './Site'
import {publicVisit} from './traffic'
import {recordVisit} from './record'
const props=JSON.parse(document.getElementById('store-data').textContent)
hydrate(<Site {...props}/>,document.getElementById('__next'))
if(props.d.catalogOnly)publicVisit();else recordVisit(location.pathname)