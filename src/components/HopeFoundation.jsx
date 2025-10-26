import React, { useContext, useState } from "react";
import { Link } from "react-router-dom";
import { UserContext } from "./UserProvider";
import Header from "./layout/Header";
import Footer from "./layout/Footer";
import Button from "./ui/Button";
import Card from "./ui/Card";
import Badge from "./ui/Badge";
import ProgressBar from "./ui/ProgressBar";
import Avatar from "./ui/Avatar";

export default function HopeFoundation() {
  const { userData } = useContext(UserContext);
  const [stats] = useState({
    totalDonated: 2847392,
    peopleHelped: 15847,
    activeCampaigns: 342,
    successRate: 94
  });

  // Mock data for featured campaigns
  const featuredCampaigns = [
    {
      id: 1,
      title: "Emergency Medical Treatment for Sarah",
      description: "Help Sarah get the life-saving surgery she desperately needs.",
      image: "https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=400&h=300&fit=crop",
      raised: 15420,
      goal: 25000,
      donors: 89,
      category: "Medical",
      urgency: "Critical",
      location: "New York, NY",
      verified: true
    },
    {
      id: 2,
      title: "Education Fund for Rural Children",
      description: "Providing quality education to underprivileged children in rural areas.",
      image: "https://images.unsplash.com/photo-1497486751825-1233686d5d80?w=400&h=300&fit=crop",
      raised: 8750,
      goal: 15000,
      donors: 156,
      category: "Education",
      urgency: "High",
      location: "Rural India",
      verified: true
    },
    {
      id: 3,
      title: "Clean Water Initiative",
      description: "Building wells to provide clean drinking water to remote villages.",
      image: "https://images.unsplash.com/photo-1541544181051-e46607bc22a4?w=400&h=300&fit=crop",
      raised: 22100,
      goal: 30000,
      donors: 203,
      category: "Water",
      urgency: "Medium",
      location: "Kenya",
      verified: true
    }
  ];

  const impactCategories = [
    {
      icon: "🏥",
      title: "Medical Care",
      description: "Life-saving treatments and medical support",
      count: "2,847",
      color: "text-error-600"
    },
    {
      icon: "📚",
      title: "Education",
      description: "Quality education for underprivileged children",
      count: "5,234",
      color: "text-primary-600"
    },
    {
      icon: "🏠",
      title: "Housing",
      description: "Safe shelter and housing assistance",
      count: "1,892",
      color: "text-secondary-600"
    },
    {
      icon: "🍽️",
      title: "Food Security",
      description: "Nutritious meals for families in need",
      count: "8,456",
      color: "text-success-600"
    }
  ];

  const testimonials = [
    {
      id: 1,
      name: "Rina's Mother",
      location: "West Bengal",
      image: "https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face",
      quote: "Because of your help, my daughter can now go to school. We are so grateful for this opportunity.",
      category: "Education"
    },
    {
      id: 2,
      name: "Suresh",
      location: "Farmer",
      image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face",
      quote: "The medical aid I received saved my life. I have a second chance to support my family. Thank you!",
      category: "Medical"
    },
    {
      id: 3,
      name: "Priya",
      location: "Student",
      image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&crop=face",
      quote: "The daily meals we get at the center help me focus on my studies instead of my hunger. I love learning!",
      category: "Food"
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary-600 via-primary-700 to-secondary-600 text-white py-20 overflow-hidden">
        <div className="absolute inset-0 bg-black opacity-10"></div>
        <div className="absolute inset-0">
          <div className="absolute top-10 left-10 w-20 h-20 bg-white opacity-10 rounded-full animate-pulse"></div>
          <div className="absolute bottom-20 right-20 w-32 h-32 bg-white opacity-5 rounded-full animate-pulse"></div>
          <div className="absolute top-1/2 left-1/3 w-16 h-16 bg-white opacity-10 rounded-full animate-pulse"></div>
        </div>

        <div className="container mx-auto relative z-10">
          <div className="max-w-4xl mx-auto text-center animate-fade-in">
            <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
              Together, We Can
              <span className="block bg-gradient-to-r from-yellow-300 to-orange-300 bg-clip-text text-transparent">
                Make a Difference
              </span>
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-blue-100 max-w-2xl mx-auto">
              Your compassion can transform lives. Join thousands of donors making real impact in communities worldwide.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <Button size="lg" variant="secondary" to="/donate" className="text-lg px-8 py-4">
                Start Donating
              </Button>
              <Button size="lg" variant="outline" to="/start" className="text-lg px-8 py-4 border-white text-white hover:bg-white hover:text-primary-600">
                Create Campaign
              </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto">
              <div className="text-center animate-slide-up">
                <div className="text-3xl font-bold text-yellow-300">${(stats.totalDonated / 1000000).toFixed(1)}M+</div>
                <div className="text-blue-200 text-sm">Total Donated</div>
              </div>
              <div className="text-center animate-slide-up" style={{ animationDelay: '0.1s' }}>
                <div className="text-3xl font-bold text-yellow-300">{(stats.peopleHelped / 1000).toFixed(0)}K+</div>
                <div className="text-blue-200 text-sm">People Helped</div>
              </div>
              <div className="text-center animate-slide-up" style={{ animationDelay: '0.2s' }}>
                <div className="text-3xl font-bold text-yellow-300">{stats.activeCampaigns}+</div>
                <div className="text-blue-200 text-sm">Active Campaigns</div>
              </div>
              <div className="text-center animate-slide-up" style={{ animationDelay: '0.3s' }}>
                <div className="text-3xl font-bold text-yellow-300">{stats.successRate}%</div>
                <div className="text-blue-200 text-sm">Success Rate</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Campaigns Section */}
      <section className="py-16 bg-white">
        <div className="container mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Featured Campaigns</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Discover urgent causes that need your support. Every donation makes a real difference.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredCampaigns.map((campaign, index) => (
              <Card key={campaign.id} hover className="overflow-hidden animate-slide-up" style={{ animationDelay: `${index * 0.1}s` }}>
                <div className="relative">
                  <img
                    src={campaign.image}
                    alt={campaign.title}
                    className="w-full h-48 object-cover"
                  />
                  <div className="absolute top-4 left-4 flex gap-2">
                    <Badge variant={campaign.urgency === 'Critical' ? 'error' : campaign.urgency === 'High' ? 'warning' : 'info'}>
                      {campaign.urgency}
                    </Badge>
                    {campaign.verified && (
                      <Badge variant="success" className="flex items-center gap-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        Verified
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="primary">{campaign.category}</Badge>
                    <span className="text-sm text-gray-500">{campaign.location}</span>
                  </div>

                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{campaign.title}</h3>
                  <p className="text-gray-600 mb-4 line-clamp-2">{campaign.description}</p>

                  <div className="mb-4">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-gray-700">
                        ${campaign.raised.toLocaleString()} raised
                      </span>
                      <span className="text-sm text-gray-500">
                        ${campaign.goal.toLocaleString()} goal
                      </span>
                    </div>
                    <ProgressBar
                      value={campaign.raised}
                      max={campaign.goal}
                      variant="primary"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">{campaign.donors} donors</span>
                    <Button size="sm" variant="primary">
                      Donate Now
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <div className="text-center mt-12">
            <Button variant="outline" size="lg" to="/discover">
              View All Campaigns
            </Button>
          </div>
        </div>
      </section>

      {/* Impact Categories Section */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Our Impact Areas</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              We focus on the most critical needs in communities worldwide.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {impactCategories.map((category, index) => (
              <Card key={category.title} hover className="text-center animate-slide-up" style={{ animationDelay: `${index * 0.1}s` }}>
                <div className="text-4xl mb-4">{category.icon}</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{category.title}</h3>
                <p className="text-gray-600 mb-4">{category.description}</p>
                <div className={`text-2xl font-bold ${category.color}`}>
                  {category.count}
                </div>
                <p className="text-sm text-gray-500">people helped</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-16 bg-white">
        <div className="container mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">How It Works</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Making a difference is simple. Here's how our platform connects hearts and creates hope.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center animate-slide-up">
              <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🔍</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Discover</h3>
              <p className="text-gray-600">
                Browse verified campaigns and find causes that resonate with your heart.
              </p>
            </div>

            <div className="text-center animate-slide-up" style={{ animationDelay: '0.1s' }}>
              <div className="w-16 h-16 bg-success-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">💝</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Donate</h3>
              <p className="text-gray-600">
                Make secure donations of any amount. Every contribution makes a difference.
              </p>
            </div>

            <div className="text-center animate-slide-up" style={{ animationDelay: '0.2s' }}>
              <div className="w-16 h-16 bg-secondary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">📊</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Track Impact</h3>
              <p className="text-gray-600">
                See real-time updates and track how your donations are making a difference.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Voices of Hope</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Real stories from real people whose lives have been transformed by your generosity.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <Card key={testimonial.id} className="text-center animate-slide-up" style={{ animationDelay: `${index * 0.1}s` }}>
                <Avatar
                  src={testimonial.image}
                  alt={testimonial.name}
                  size="xl"
                  className="mx-auto mb-4"
                />
                <blockquote className="text-gray-600 italic mb-4">
                  "{testimonial.quote}"
                </blockquote>
                <div>
                  <p className="font-semibold text-gray-900">{testimonial.name}</p>
                  <p className="text-sm text-gray-500">{testimonial.location}</p>
                  <Badge variant="primary" size="sm" className="mt-2">
                    {testimonial.category}
                  </Badge>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Call to Action Section */}
      <section className="py-16 bg-gradient-to-r from-primary-600 to-secondary-600 text-white">
        <div className="container mx-auto text-center">
          <h2 className="text-4xl font-bold mb-4">Ready to Make a Difference?</h2>
          <p className="text-xl mb-8 max-w-2xl mx-auto">
            Join thousands of compassionate people who are already changing lives.
            Your journey of impact starts with a single click.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {userData ? (
              <>
                <Button size="lg" variant="secondary" to="/discover">
                  Start Donating
                </Button>
                {userData.data?.role === 'needy' && (
                  <Button size="lg" variant="outline" to="/create-request" className="border-white text-white hover:bg-white hover:text-primary-600">
                    Create Help Request
                  </Button>
                )}
              </>
            ) : (
              <>
                <Button size="lg" variant="secondary" to="/signup">
                  Join as Donor
                </Button>
                <Button size="lg" variant="outline" to="/signup?role=needy" className="border-white text-white hover:bg-white hover:text-primary-600">
                  Get Help
                </Button>
              </>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}