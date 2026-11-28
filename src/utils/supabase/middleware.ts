import { isMockMode } from '../mockMode'
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
    if (isMockMode) return NextResponse.next({ request })
    let supabaseResponse = NextResponse.next({ request })

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll: () => request.cookies.getAll(),
                setAll: (cookiesToSet) => {
                    cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
                    supabaseResponse = NextResponse.next({ request })
                    cookiesToSet.forEach(({ name, value, options }) =>
                    supabaseResponse.cookies.set(name, value, options)
                    )
                },
            },
        }
    )

    const { data: { user } } = await supabase.auth.getUser()

    const path = request.nextUrl.pathname
    const publicPaths = ['/', '/login', '/register']
    // certificates are checked by anyone who has the code
    const isPublicPath = publicPaths.includes(path) || path.startsWith('/auth')
        || path.startsWith('/certificate/')

    if (!user && !isPublicPath) {
        const url = request.nextUrl.clone()
        url.pathname = '/login'
        // after login she goes back where she was (e.g. the QR Code check-in link)
        url.search = ''
        url.searchParams.set('next', path + request.nextUrl.search)
        return NextResponse.redirect(url)
    }

    if (user && (path === '/login' || path === '/register')) {
        const url = request.nextUrl.clone()
        url.pathname = '/'
        return NextResponse.redirect(url)
    }

    return supabaseResponse
}