import {getServerSideProps} from './site-data'
import assets from '../data/fast-styles.json'
export async function storeProps(ctx,route){
 const result=await getServerSideProps({...ctx,params:{route}})
 if(result.props&&process.env.NODE_ENV==='production'){
  const {d}=result.props
  result.props.fast={script:assets.script,css:d.kind==='home'?assets.home:(assets.slugCss[route[1]]||assets.product)}
 }
 return result
}