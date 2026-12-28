import {getServerSideProps as load} from '../server/site-data'
export {default} from '../ui/StorePage'
export const getServerSideProps=ctx=>load(ctx)
