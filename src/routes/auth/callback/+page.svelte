<script>
  import { 
    linkWithCredential, 
    signInWithCredential, 
    GoogleAuthProvider,
    AuthErrorCodes
  } from 'firebase/auth'
  import { setupCalendarsOfAccount } from '$lib/features/google-calendar/gcal.js'
  import { onMount } from 'svelte'
  import User from '$lib/db/models/User.js'
  import GCalAccount from '$lib/db/models/GCalAccount.js'
  import { cloudFunction } from '$lib/utils/cloudFunctions.js'
  import { unlinkDemoGoogleCalendarAccount } from '$lib/db/demoGoogleAccount.js'
  import { firebaseAuth, loggedIn, user } from '$lib/store'
  import { page } from '$app/state'
  import { goto } from '$app/navigation'
  import { consumeAgentOauthReturn } from '$lib/features/agent-mcp/oauthReturn.ts'

  onMount(handleOAuthRedirect)

  async function handleOAuthRedirect () {
    const { data: { tokens, email, id } } = await cloudFunction('exchangeForTokens', {
      authorizationCode: page.url.searchParams.get('code'),
      redirect_uri: page.url.origin + '/auth/callback',
    })

    const credential = GoogleAuthProvider.credential(tokens.id_token)

    try {
      const result = await linkWithCredential($firebaseAuth.currentUser, credential) // `.currentUser` is the anonymous account
      user.update(u => ({ ...u, uid: result.user.uid })) // GCalAccount implicitly depends on get(user)
      await Promise.all([
        User.update({ email: result.user.email }),
        GCalAccount.create(email, id, tokens)
      ])
      cloudFunction('sendWelcomeEmail').catch(console.error)
      await unlinkDemoGoogleCalendarAccount(result.user.uid, id)
      goto(consumeAgentOauthReturn('/' + result.user.uid))
      loggedIn.set(true)
      setupCalendarsOfAccount(tokens.refresh_token, id)
    } catch (error) { // returning user
      if (error.code === AuthErrorCodes.CREDENTIAL_ALREADY_IN_USE) {
        const result = await signInWithCredential($firebaseAuth, credential)
        goto(consumeAgentOauthReturn('/' + result.user.uid))
        loggedIn.set(true)
      } 
      else throw error
    }
  }
</script>

<div class="p-4">
  Welcome! Preparing your account...
</div>