import {storeProps} from '../../server/fast-store'
export {default} from '../../ui/StorePage'
export const config={unstable_runtimeJS:false}
export const getServerSideProps=ctx=>storeProps(ctx,['products',ctx.params.slug])
