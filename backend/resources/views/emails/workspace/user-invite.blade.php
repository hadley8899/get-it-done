@component('mail::message')
Hi, {{ auth()->user()->name }} has invited you to join the workspace {{ $workspace->name }}

<br/>
Create an account with the email address that received this invitation. Verify that address, then return to Workspace invites to accept.

@component('mail::button', ['url' => $url])
Create account
@endcomponent

If you did not request to join the workspace, please ignore this email.

Thanks,<br>
{{ config('app.name') }}
@endcomponent
