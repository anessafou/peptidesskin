import Head from 'next/head'
import {publicVisit} from '../ui/traffic'
import {recordVisit} from '../ui/record'
import assets from '../data/store-styles.json'
import {useEffect} from 'react'
import {useRouter} from 'next/router'
export default function App({Component,pageProps}){
 const {asPath}=useRouter()
 useEffect(()=>{
  if(/^\/(admin|dashboard)/.test(asPath))return
  if(pageProps.d?.catalogOnly)publicVisit();else recordVisit(asPath)
 },[asPath])
 return <>{!pageProps.fast&&<Head><link rel="stylesheet" href={assets.full}/></Head>}<Component key={pageProps.d?.path} {...pageProps}/></>}
